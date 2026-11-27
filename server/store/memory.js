// In-memory store with the same interface as the MongoDB store. Used by the tests.
import { randomUUID } from 'node:crypto';
import { escapeRegex } from '../validate.js';

const clone = (o) => (o ? structuredClone(o) : null);

export function createMemoryStore() {
  const events = new Map();
  const registrations = new Map();

  const matches = (e, f) => {
    if (f.status && e.status !== f.status) return false;
    if (f.hostUid && e.hostUid !== f.hostUid) return false;
    if (!f.includePast && f.status === 'approved' && e.startsAt < new Date()) return false;
    if (f.category && e.category !== f.category) return false;
    if (f.price === 'free' && e.price !== 0) return false;
    if (f.price === 'paid' && !(e.price > 0)) return false;
    if (f.location && !new RegExp(escapeRegex(f.location), 'i').test(e.location)) return false;
    if (f.q) {
      const re = new RegExp(escapeRegex(f.q), 'i');
      if (![e.title, e.description, e.venue, e.location].some((t) => re.test(t))) return false;
    }
    return true;
  };

  return {
    async createEvent(data) {
      const e = { ...data, id: randomUUID(), createdAt: new Date() };
      events.set(e.id, e);
      return clone(e);
    },
    async getEvent(id) {
      return clone(events.get(id));
    },
    async listEvents(filters = {}) {
      return [...events.values()]
        .filter((e) => matches(e, filters))
        .sort((a, b) => (filters.newestFirst ? b.createdAt - a.createdAt : a.startsAt - b.startsAt))
        .map(clone);
    },
    async updateEvent(id, patch) {
      const e = events.get(id);
      if (!e) return null;
      Object.assign(e, patch);
      return clone(e);
    },
    async deleteEvent(id) {
      events.delete(id);
      for (const [rid, r] of registrations) if (r.eventId === id) registrations.delete(rid);
    },
    async countEvents() {
      const out = { pending: 0, approved: 0, rejected: 0 };
      for (const e of events.values()) out[e.status] += 1;
      return out;
    },
    async countRegistrations(eventIds) {
      const out = {};
      for (const id of eventIds) out[id] = { registered: 0, checkedIn: 0 };
      for (const r of registrations.values()) {
        if (!out[r.eventId]) continue;
        out[r.eventId].registered += 1;
        if (r.status === 'checked_in') out[r.eventId].checkedIn += 1;
      }
      return out;
    },
    async createRegistration(data) {
      for (const r of registrations.values())
        if (r.eventId === data.eventId && r.uid === data.uid) {
          const err = new Error('duplicate');
          err.code = 11000;
          throw err;
        }
      const r = { ...data, id: randomUUID(), createdAt: data.createdAt || new Date() };
      registrations.set(r.id, r);
      return clone(r);
    },
    async findRegistration(eventId, uid) {
      for (const r of registrations.values()) if (r.eventId === eventId && r.uid === uid) return clone(r);
      return null;
    },
    async findRegistrationByTicket(eventId, ticketCode) {
      for (const r of registrations.values())
        if (r.eventId === eventId && r.ticketCode === ticketCode) return clone(r);
      return null;
    },
    async updateRegistration(id, patch) {
      const r = registrations.get(id);
      if (!r) return null;
      Object.assign(r, patch);
      return clone(r);
    },
    async deleteRegistration(id) {
      registrations.delete(id);
    },
    async listRegistrationsForEvent(eventId) {
      return [...registrations.values()]
        .filter((r) => r.eventId === eventId)
        .sort((a, b) => a.createdAt - b.createdAt)
        .map(clone);
    },
    async listRegistrationsForUser(uid) {
      return [...registrations.values()]
        .filter((r) => r.uid === uid)
        .sort((a, b) => b.createdAt - a.createdAt)
        .map(clone);
    },
    // Registrations per day (UTC date string -> count) since `since`, optionally for some events only.
    async registrationTrend({ eventIds = null, since }) {
      const out = {};
      for (const r of registrations.values()) {
        if (eventIds && !eventIds.includes(r.eventId)) continue;
        if (r.createdAt < since) continue;
        const day = r.createdAt.toISOString().slice(0, 10);
        out[day] = (out[day] || 0) + 1;
      }
      return out;
    },
  };
}
