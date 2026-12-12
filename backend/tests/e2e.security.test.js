import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from '@jest/globals';
import express from 'express';
import request from 'supertest';
import app from '../src/app.js';
import { createAuthRateLimiter } from '../src/middleware/rateLimit.middleware.js';
import sanitizeInput from '../src/middleware/sanitize.middleware.js';
import { resetClock, setClock } from '../src/utils/clock.js';
import { createTestAdmin } from './helpers/auth.helper.js';
import { clearDatabase, connectTestDB, disconnectTestDB } from './helpers/db.helper.js';

describe('Cross-cutting E2E flow, error consistency & security', () => {
  const fixedNow = new Date('2026-06-01T10:00:00.000Z');

  beforeAll(async () => {
    await connectTestDB();
  });

  beforeEach(async () => {
    await clearDatabase();
    setClock(fixedNow);
  });

  afterEach(() => {
    resetClock();
  });

  afterAll(async () => {
    await disconnectTestDB();
  });

  it('sets Helmet security headers, trust proxy, and disables x-powered-by', async () => {
    const response = await request(app).get('/api/health');

    expect(response.status).toBe(200);
    expect(app.get('trust proxy')).toBe(1);
    expect(response.headers['x-content-type-options']).toBe('nosniff');
    expect(response.headers['x-powered-by']).toBeUndefined();
  });

  it('sanitizes NoSQL injection operators ($gt, $ne, dotted keys) from input', async () => {
    const testApp = express();
    testApp.use(express.json());
    testApp.use(sanitizeInput);
    testApp.post('/echo', (req, res) => {
      res.status(200).json({ body: req.body, query: req.query });
    });

    const response = await request(testApp)
      .post('/echo?filter[$ne]=1')
      .send({
        email: { $gt: '' },
        nested: [{ 'a.b': 'x', safe: 'ok' }],
      });

    expect(response.status).toBe(200);
    expect(response.body.body.email).toEqual({});
    expect(response.body.body.nested[0]).toEqual({ safe: 'ok' });
    expect(response.body.query.filter).toEqual({});
  });

  it('enforces auth rate limiting after max requests', async () => {
    const testApp = express();
    testApp.use('/auth', createAuthRateLimiter({ max: 2, windowMs: 60_000 }), (_req, res) => {
      res.status(200).json({ success: true });
    });

    expect((await request(testApp).post('/auth')).status).toBe(200);
    expect((await request(testApp).post('/auth')).status).toBe(200);

    const limitedRes = await request(testApp).post('/auth');
    expect(limitedRes.status).toBe(429);
    expect(limitedRes.body.success).toBe(false);
  });

  it('executes full user + admin lifecycle end-to-end cleanly', async () => {
    // 1. User registers
    const registerRes = await request(app).post('/api/auth/register').send({
      name: 'E2E User',
      email: 'e2e@example.com',
      password: 'Password123!',
    });
    expect(registerRes.status).toBe(201);
    const userToken = registerRes.body.data.token;

    // 2. Admin creates an event
    const { token: adminToken } = await createTestAdmin();
    const createRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'E2E-100',
        name: 'Jazz Under Stars',
        venue: 'Riverfront Amphitheatre',
        category: 'concert',
        date: '2026-07-20T20:00:00.000Z',
        ticketPrice: 80,
        seatsAvailable: 10,
      });
    expect(createRes.status).toBe(201);
    const eventId = createRes.body.data._id;

    // 3. User searches for the event
    const searchRes = await request(app)
      .get('/api/events/search?name=jazz&category=concert')
      .set('Authorization', `Bearer ${userToken}`);
    expect(searchRes.status).toBe(200);
    expect(searchRes.body.data).toHaveLength(1);

    // 4. User books 2 tickets
    const bookRes = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 2 });
    expect(bookRes.status).toBe(201);
    expect(bookRes.body.data.totalPrice).toBe(160);
    const bookingId = bookRes.body.data._id;

    // 5. Admin adds seats and increases ticket price
    const addSeatsRes = await request(app)
      .post(`/api/events/${eventId}/add-seats`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ seats: 5 });
    expect(addSeatsRes.body.data.seatsAvailable).toBe(13);

    await request(app)
      .put(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ ticketPrice: 120 });

    // 6. User views My Bookings -> historical price snapshot preserved
    const myBookingsRes = await request(app)
      .get('/api/bookings/me')
      .set('Authorization', `Bearer ${userToken}`);
    expect(myBookingsRes.status).toBe(200);
    expect(myBookingsRes.body.data[0].totalPrice).toBe(160);

    // 7. Admin cannot delete event with confirmed booking (409)
    const blockedDeleteRes = await request(app)
      .delete(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(blockedDeleteRes.status).toBe(409);

    // 8. User cancels booking -> seats restored, event can now be deleted
    const cancelRes = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${userToken}`);
    expect(cancelRes.status).toBe(200);
    expect(cancelRes.body.data.status).toBe('cancelled');

    const deleteRes = await request(app)
      .delete(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(deleteRes.status).toBe(200);
  });
});

