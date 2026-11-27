// EventSpot REST API (Express). The store and token verifier are injected so the API
// can run against MongoDB in production and an in-memory store in tests.
import express from 'express';
import { randomBytes } from 'node:crypto';
import { validateEvent, parseFilters, CATEGORIES } from './validate.js';
import { sampleEvents } from './sampleEvents.js';

const TICKET_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no 0/O or 1/I, easier to read out at the door

function newTicketCode() {
  const bytes = randomBytes(6);
  let code = 'ES-';
  for (const b of bytes) code += TICKET_CHARS[b % TICKET_CHARS.length];
  return code;
}

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

function dayKeys(days) {
  const keys = [];
  const today = new Date();
  for (let i = days - 1; i >= 0; i -= 1) {
    keys.push(new Date(today.getTime() - i * 86400000).toISOString().slice(0, 10));
  }
  return keys;
}

export function createApp({ store, verifyToken, adminEmails = [], ready = async () => {} }) {
  const admins = new Set(adminEmails.map((e) => e.trim().toLowerCase()).filter(Boolean));
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '100kb' }));
  app.use('/api', wrap(async (req, res, next) => {
    await ready();
    next();
  }));

  // Reads the Firebase ID token if one is sent; routes decide whether it is required.
  app.use('/api', wrap(async (req, res, next) => {
    const header = req.get('authorization') || '';
    req.user = null;
    if (header.startsWith('Bearer ')) {
      try {
        const user = await verifyToken(header.slice(7));
        req.user = { ...user, isAdmin: admins.has(user.email) };
      } catch {
        throw new HttpError(401, 'Your session has expired. Please sign in again.');
      }
    }
    next();
  }));

  const requireUser = (req) => {
    if (!req.user) throw new HttpError(401, 'Please sign in first.');
    return req.user;
  };
  const requireAdmin = (req) => {
    const user = requireUser(req);
    if (!user.isAdmin) throw new HttpError(403, 'Admins only.');
    return user;
  };
  const loadEvent = async (id) => {
    const event = await store.getEvent(id);
    if (!event) throw new HttpError(404, 'Event not found.');
    return event;
  };
  const canManage = (user, event) => user && (user.isAdmin || user.uid === event.hostUid);
  const withCounts = async (events) => {
    const counts = await store.countRegistrations(events.map((e) => e.id));
    return events.map((e) => ({ ...e, ...counts[e.id] }));
  };
  const publicEvent = (e) => {
    const { hostEmail, reviewedBy, ...rest } = e;
    return rest;
  };

  app.get('/api/health', (req, res) => res.json({ ok: true }));

  app.get('/api/meta', (req, res) => res.json({ categories: CATEGORIES }));

  app.get('/api/me', wrap(async (req, res) => {
    res.json(requireUser(req));
  }));

  // Search and filters over approved, upcoming events.
  app.get('/api/events', wrap(async (req, res) => {
    const filters = { ...parseFilters(req.query), status: 'approved' };
    const events = await withCounts(await store.listEvents(filters));
    res.json(events.map(publicEvent));
  }));

  app.get('/api/events/:id', wrap(async (req, res) => {
    const event = await loadEvent(req.params.id);
    const manager = canManage(req.user, event);
    if (event.status !== 'approved' && !manager) throw new HttpError(404, 'Event not found.');
    const [withCount] = await withCounts([event]);
    const myRegistration = req.user ? await store.findRegistration(event.id, req.user.uid) : null;
    res.json({ ...(manager ? withCount : publicEvent(withCount)), canManage: Boolean(manager), myRegistration });
  }));

  // Hosting: any signed-in user can submit an event; it waits for admin approval.
  app.post('/api/events', wrap(async (req, res) => {
    const user = requireUser(req);
    const { value, error } = validateEvent(req.body);
    if (error) throw new HttpError(400, error);
    const event = await store.createEvent({
      ...value,
      hostUid: user.uid,
      hostName: user.name,
      hostEmail: user.email,
      status: user.isAdmin ? 'approved' : 'pending',
      reviewNote: '',
    });
    res.status(201).json(event);
  }));

  // Hosts can edit their event; an edit sends a non-admin's event back for review.
  app.put('/api/events/:id', wrap(async (req, res) => {
    const user = requireUser(req);
    const event = await loadEvent(req.params.id);
    if (!canManage(user, event)) throw new HttpError(403, 'Only the host can edit this event.');
    const { value, error } = validateEvent(req.body);
    if (error) throw new HttpError(400, error);
    const count = (await store.countRegistrations([event.id]))[event.id].registered;
    if (value.capacity < count) throw new HttpError(400, `Capacity cannot be below the ${count} people already registered.`);
    const status = user.isAdmin ? event.status : 'pending';
    res.json(await store.updateEvent(event.id, { ...value, status, reviewNote: '' }));
  }));

  app.delete('/api/events/:id', wrap(async (req, res) => {
    const user = requireUser(req);
    const event = await loadEvent(req.params.id);
    if (!canManage(user, event)) throw new HttpError(403, 'Only the host can delete this event.');
    await store.deleteEvent(event.id);
    res.status(204).end();
  }));

  // Ticket registration.
  app.post('/api/events/:id/register', wrap(async (req, res) => {
    const user = requireUser(req);
    const event = await loadEvent(req.params.id);
    if (event.status !== 'approved') throw new HttpError(400, 'This event is not open for registration.');
    if (new Date(event.startsAt) < new Date()) throw new HttpError(400, 'This event has already started.');
    if (await store.findRegistration(event.id, user.uid)) throw new HttpError(409, 'You are already registered.');
    const { registered } = (await store.countRegistrations([event.id]))[event.id];
    if (registered >= event.capacity) throw new HttpError(409, 'This event is full.');
    try {
      const registration = await store.createRegistration({
        eventId: event.id,
        uid: user.uid,
        name: user.name,
        email: user.email,
        ticketCode: newTicketCode(),
        status: 'registered',
      });
      res.status(201).json(registration);
    } catch (err) {
      if (err.code === 11000) throw new HttpError(409, 'You are already registered.');
      throw err;
    }
  }));

  app.delete('/api/events/:id/register', wrap(async (req, res) => {
    const user = requireUser(req);
    const registration = await store.findRegistration(req.params.id, user.uid);
    if (!registration) throw new HttpError(404, 'You are not registered for this event.');
    if (registration.status === 'checked_in') throw new HttpError(400, 'You have already been checked in.');
    await store.deleteRegistration(registration.id);
    res.status(204).end();
  }));

  // Attendee list and check-in, for the host and admins.
  app.get('/api/events/:id/registrations', wrap(async (req, res) => {
    const user = requireUser(req);
    const event = await loadEvent(req.params.id);
    if (!canManage(user, event)) throw new HttpError(403, 'Only the host can see attendees.');
    res.json(await store.listRegistrationsForEvent(event.id));
  }));

  app.post('/api/events/:id/checkin', wrap(async (req, res) => {
    const user = requireUser(req);
    const event = await loadEvent(req.params.id);
    if (!canManage(user, event)) throw new HttpError(403, 'Only the host can check people in.');
    const code = String(req.body?.ticketCode || '').trim().toUpperCase();
    if (!code) throw new HttpError(400, 'Enter a ticket code.');
    const registration = await store.findRegistrationByTicket(event.id, code);
    if (!registration) throw new HttpError(404, 'No ticket with that code for this event.');
    if (registration.status === 'checked_in') throw new HttpError(409, `${registration.name} is already checked in.`);
    res.json(await store.updateRegistration(registration.id, { status: 'checked_in', checkedInAt: new Date() }));
  }));

  // Registration trend: registrations per day for the last N days.
  app.get('/api/events/:id/trend', wrap(async (req, res) => {
    const user = requireUser(req);
    const event = await loadEvent(req.params.id);
    if (!canManage(user, event)) throw new HttpError(403, 'Only the host can see this.');
    const days = Math.min(Math.max(Number(req.query.days) || 14, 7), 60);
    const keys = dayKeys(days);
    const counts = await store.registrationTrend({ eventIds: [event.id], since: new Date(`${keys[0]}T00:00:00Z`) });
    res.json(keys.map((date) => ({ date, count: counts[date] || 0 })));
  }));

  app.get('/api/me/events', wrap(async (req, res) => {
    const user = requireUser(req);
    const events = await store.listEvents({ hostUid: user.uid, includePast: true, newestFirst: true });
    res.json(await withCounts(events));
  }));

  app.get('/api/me/registrations', wrap(async (req, res) => {
    const user = requireUser(req);
    const registrations = await store.listRegistrationsForUser(user.uid);
    const out = [];
    for (const r of registrations) {
      const event = await store.getEvent(r.eventId);
      if (event) out.push({ ...r, event: publicEvent(event) });
    }
    res.json(out);
  }));

  // Admin vetting.
  app.get('/api/admin/events', wrap(async (req, res) => {
    requireAdmin(req);
    const status = ['pending', 'approved', 'rejected'].includes(req.query.status) ? req.query.status : 'pending';
    const events = await store.listEvents({ status, includePast: true, newestFirst: true });
    res.json(await withCounts(events));
  }));

  app.post('/api/admin/events/:id/review', wrap(async (req, res) => {
    const admin = requireAdmin(req);
    const event = await loadEvent(req.params.id);
    const decision = req.body?.decision;
    if (!['approve', 'reject'].includes(decision)) throw new HttpError(400, 'Decision must be approve or reject.');
    const note = String(req.body?.note || '').trim().slice(0, 300);
    if (decision === 'reject' && !note) throw new HttpError(400, 'Give the host a reason for rejecting.');
    res.json(await store.updateEvent(event.id, {
      status: decision === 'approve' ? 'approved' : 'rejected',
      reviewNote: note,
      reviewedBy: admin.email,
      reviewedAt: new Date(),
    }));
  }));

  app.get('/api/admin/stats', wrap(async (req, res) => {
    requireAdmin(req);
    const keys = dayKeys(30);
    const [events, counts] = await Promise.all([
      store.countEvents(),
      store.registrationTrend({ since: new Date(`${keys[0]}T00:00:00Z`) }),
    ]);
    res.json({ events, trend: keys.map((date) => ({ date, count: counts[date] || 0 })) });
  }));

  // Loads sample events into an empty database (admin only), so a fresh deployment is not blank.
  app.post('/api/admin/seed', wrap(async (req, res) => {
    const admin = requireAdmin(req);
    const counts = await store.countEvents();
    if (counts.pending + counts.approved + counts.rejected > 0)
      throw new HttpError(409, 'Sample events can only be loaded into an empty database.');
    const created = [];
    for (const e of sampleEvents()) {
      created.push(await store.createEvent({
        ...e,
        imageUrl: '',
        hostUid: admin.uid,
        hostName: 'EventSpot Team',
        hostEmail: admin.email,
        status: 'approved',
        reviewNote: '',
      }));
    }
    res.status(201).json({ created: created.length });
  }));

  app.use('/api', (req, res) => res.status(404).json({ error: 'Not found' }));

  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    const status = err.status || (err.type === 'entity.parse.failed' ? 400 : 500);
    if (status >= 500) console.error(err);
    res.status(status).json({ error: status >= 500 ? 'Something went wrong on our side. Please try again.' : err.message });
  });

  return app;
}
