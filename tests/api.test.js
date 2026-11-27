import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../server/app.js';
import { createMemoryStore } from '../server/store/memory.js';

// Test tokens look like "uid|email|name"; the fake verifier rejects "bad".
const fakeVerify = async (token) => {
  if (token === 'bad') throw new Error('invalid');
  const [uid, email, name] = token.split('|');
  return { uid, email, name };
};
const ADMIN = 'Bearer admin1|admin@example.com|Admin';
const HOST = 'Bearer host1|host@example.com|Hosty';
const ALICE = 'Bearer alice1|alice@example.com|Alice';
const BOB = 'Bearer bob1|bob@example.com|Bob';

const inDays = (d) => new Date(Date.now() + d * 86400000).toISOString();
const eventBody = (over = {}) => ({
  title: 'React Kochi Meetup',
  description: 'Monthly meetup for React developers in Kochi.',
  category: 'Tech',
  location: 'Kochi',
  venue: 'Infopark Phase 1',
  startsAt: inDays(5),
  price: 0,
  capacity: 2,
  ...over,
});

let app;
let store;
beforeEach(() => {
  store = createMemoryStore();
  app = createApp({ store, verifyToken: fakeVerify, adminEmails: ['admin@example.com'] });
});

async function approvedEvent(over) {
  const created = await request(app).post('/api/events').set('Authorization', HOST).send(eventBody(over));
  await request(app).post(`/api/admin/events/${created.body.id}/review`).set('Authorization', ADMIN).send({ decision: 'approve' });
  return created.body;
}

describe('auth', () => {
  it('rejects writes without a token and with a bad token', async () => {
    expect((await request(app).post('/api/events').send(eventBody())).status).toBe(401);
    expect((await request(app).get('/api/me').set('Authorization', 'Bearer bad')).status).toBe(401);
  });
  it('marks admins by email', async () => {
    expect((await request(app).get('/api/me').set('Authorization', ADMIN)).body.isAdmin).toBe(true);
    expect((await request(app).get('/api/me').set('Authorization', ALICE)).body.isAdmin).toBe(false);
  });
});

describe('hosting and admin vetting', () => {
  it('validates event input', async () => {
    const res = await request(app).post('/api/events').set('Authorization', HOST).send(eventBody({ category: 'Nope' }));
    expect(res.status).toBe(400);
    const past = await request(app).post('/api/events').set('Authorization', HOST).send(eventBody({ startsAt: inDays(-1) }));
    expect(past.status).toBe(400);
  });

  it('keeps a new event pending and hidden until an admin approves it', async () => {
    const created = await request(app).post('/api/events').set('Authorization', HOST).send(eventBody());
    expect(created.status).toBe(201);
    expect(created.body.status).toBe('pending');
    expect((await request(app).get('/api/events')).body).toHaveLength(0);
    expect((await request(app).get(`/api/events/${created.body.id}`)).status).toBe(404);
    expect((await request(app).get(`/api/events/${created.body.id}`).set('Authorization', HOST)).status).toBe(200);

    const pending = await request(app).get('/api/admin/events').set('Authorization', ADMIN);
    expect(pending.body.map((e) => e.id)).toContain(created.body.id);
    expect((await request(app).get('/api/admin/events').set('Authorization', ALICE)).status).toBe(403);

    const approved = await request(app).post(`/api/admin/events/${created.body.id}/review`).set('Authorization', ADMIN).send({ decision: 'approve' });
    expect(approved.body.status).toBe('approved');
    expect((await request(app).get('/api/events')).body).toHaveLength(1);
  });

  it('requires a reason to reject, and an edit sends the event back for review', async () => {
    const ev = await approvedEvent();
    expect((await request(app).post(`/api/admin/events/${ev.id}/review`).set('Authorization', ADMIN).send({ decision: 'reject' })).status).toBe(400);
    const edited = await request(app).put(`/api/events/${ev.id}`).set('Authorization', HOST).send(eventBody({ title: 'React Kochi Meetup #2' }));
    expect(edited.body.status).toBe('pending');
    expect((await request(app).put(`/api/events/${ev.id}`).set('Authorization', ALICE).send(eventBody())).status).toBe(403);
  });

  it('hides the host email from the public', async () => {
    const ev = await approvedEvent();
    const pub = await request(app).get(`/api/events/${ev.id}`);
    expect(pub.body.hostEmail).toBeUndefined();
    expect(pub.body.canManage).toBe(false);
  });
});

describe('search and filters', () => {
  beforeEach(async () => {
    await approvedEvent();
    await approvedEvent({ title: 'Indie Music Night', description: 'Live bands by the beach all evening.', category: 'Music', location: 'Fort Kochi', venue: 'Beach Stage', price: 299 });
    await approvedEvent({ title: 'Watercolour Basics', description: 'Beginner painting class with materials.', category: 'Arts', location: 'Kozhikode', venue: 'Art Gallery', price: 499 });
  });
  const titles = async (qs) => (await request(app).get(`/api/events?${qs}`)).body.map((e) => e.title).sort();

  it('searches title, description and venue, case-insensitively', async () => {
    expect(await titles('q=react')).toEqual(['React Kochi Meetup']);
    expect(await titles('q=BEACH')).toEqual(['Indie Music Night']);
    expect(await titles('q=(')).toEqual([]);
  });
  it('filters by location, category and price', async () => {
    expect(await titles('location=kochi')).toEqual(['Indie Music Night', 'React Kochi Meetup']);
    expect(await titles('category=Arts')).toEqual(['Watercolour Basics']);
    expect(await titles('price=free')).toEqual(['React Kochi Meetup']);
    expect(await titles('price=paid&location=kozhikode')).toEqual(['Watercolour Basics']);
  });
});

describe('registration and check-in', () => {
  it('issues one ticket per person and enforces capacity', async () => {
    const ev = await approvedEvent({ capacity: 2 });
    const a = await request(app).post(`/api/events/${ev.id}/register`).set('Authorization', ALICE);
    expect(a.status).toBe(201);
    expect(a.body.ticketCode).toMatch(/^ES-[A-Z2-9]{6}$/);
    expect((await request(app).post(`/api/events/${ev.id}/register`).set('Authorization', ALICE)).status).toBe(409);
    expect((await request(app).post(`/api/events/${ev.id}/register`).set('Authorization', BOB)).status).toBe(201);
    const full = await request(app).post(`/api/events/${ev.id}/register`).set('Authorization', HOST);
    expect(full.status).toBe(409);
    expect(full.body.error).toMatch(/full/);

    const detail = await request(app).get(`/api/events/${ev.id}`).set('Authorization', ALICE);
    expect(detail.body.registered).toBe(2);
    expect(detail.body.myRegistration.ticketCode).toBe(a.body.ticketCode);

    const mine = await request(app).get('/api/me/registrations').set('Authorization', ALICE);
    expect(mine.body).toHaveLength(1);
    expect(mine.body[0].event.title).toBe('React Kochi Meetup');
  });

  it('does not allow registering for a pending event', async () => {
    const created = await request(app).post('/api/events').set('Authorization', HOST).send(eventBody());
    expect((await request(app).post(`/api/events/${created.body.id}/register`).set('Authorization', ALICE)).status).toBe(400);
  });

  it('lets only the host check people in, once, by ticket code', async () => {
    const ev = await approvedEvent();
    const ticket = (await request(app).post(`/api/events/${ev.id}/register`).set('Authorization', ALICE)).body.ticketCode;

    expect((await request(app).post(`/api/events/${ev.id}/checkin`).set('Authorization', BOB).send({ ticketCode: ticket })).status).toBe(403);
    expect((await request(app).post(`/api/events/${ev.id}/checkin`).set('Authorization', HOST).send({ ticketCode: 'ES-ZZZZZZ' })).status).toBe(404);
    const ok = await request(app).post(`/api/events/${ev.id}/checkin`).set('Authorization', HOST).send({ ticketCode: ticket.toLowerCase() });
    expect(ok.status).toBe(200);
    expect(ok.body.status).toBe('checked_in');
    expect((await request(app).post(`/api/events/${ev.id}/checkin`).set('Authorization', HOST).send({ ticketCode: ticket })).status).toBe(409);

    // A checked-in attendee cannot cancel.
    expect((await request(app).delete(`/api/events/${ev.id}/register`).set('Authorization', ALICE)).status).toBe(400);

    const attendees = await request(app).get(`/api/events/${ev.id}/registrations`).set('Authorization', HOST);
    expect(attendees.body).toHaveLength(1);
    const hosted = await request(app).get('/api/me/events').set('Authorization', HOST);
    expect(hosted.body[0]).toMatchObject({ registered: 1, checkedIn: 1 });
  });

  it('lets an attendee cancel before check-in', async () => {
    const ev = await approvedEvent();
    await request(app).post(`/api/events/${ev.id}/register`).set('Authorization', ALICE);
    expect((await request(app).delete(`/api/events/${ev.id}/register`).set('Authorization', ALICE)).status).toBe(204);
    expect((await request(app).get(`/api/events/${ev.id}`)).body.registered).toBe(0);
  });
});

describe('registration trend', () => {
  it('counts registrations per day over the last 14 days', async () => {
    const ev = await approvedEvent({ capacity: 10 });
    await store.createRegistration({ eventId: ev.id, uid: 'u1', name: 'U1', email: 'u1@x', ticketCode: 'ES-AAAAAA', status: 'registered', createdAt: new Date(Date.now() - 2 * 86400000) });
    await request(app).post(`/api/events/${ev.id}/register`).set('Authorization', ALICE);
    await request(app).post(`/api/events/${ev.id}/register`).set('Authorization', BOB);

    const trend = await request(app).get(`/api/events/${ev.id}/trend`).set('Authorization', HOST);
    expect(trend.body).toHaveLength(14);
    expect(trend.body.at(-1).count).toBe(2);
    expect(trend.body.at(-3).count).toBe(1);
    expect(trend.body.reduce((s, d) => s + d.count, 0)).toBe(3);
    expect((await request(app).get(`/api/events/${ev.id}/trend`).set('Authorization', ALICE)).status).toBe(403);

    const stats = await request(app).get('/api/admin/stats').set('Authorization', ADMIN);
    expect(stats.body.events.approved).toBe(1);
    expect(stats.body.trend).toHaveLength(30);
  });
});

describe('sample data', () => {
  it('loads sample events only into an empty database', async () => {
    const first = await request(app).post('/api/admin/seed').set('Authorization', ADMIN);
    expect(first.status).toBe(201);
    expect((await request(app).get('/api/events')).body.length).toBe(first.body.created);
    expect((await request(app).post('/api/admin/seed').set('Authorization', ADMIN)).status).toBe(409);
  });
});
