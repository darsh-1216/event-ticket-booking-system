import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from '@jest/globals';
import request from 'supertest';
import app from '../src/app.js';
import Booking from '../src/models/Booking.js';
import { resetClock, setClock } from '../src/utils/clock.js';
import { createTestUser } from './helpers/auth.helper.js';
import { clearDatabase, connectTestDB, disconnectTestDB } from './helpers/db.helper.js';
import { createTestEvent } from './helpers/event.helper.js';

describe('GET /api/bookings/me', () => {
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

  it('requires authentication (401 without token)', async () => {
    const response = await request(app).get('/api/bookings/me');
    expect(response.status).toBe(401);
  });

  it('returns an empty list when the user has no bookings', async () => {
    const { token } = await createTestUser();

    const response = await request(app)
      .get('/api/bookings/me')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.data).toEqual([]);
  });

  it('returns only the logged-in user bookings sorted newest first with populated event info', async () => {
    const { user: alice, token: aliceToken } = await createTestUser({ name: 'Alice' });
    const { user: bob } = await createTestUser({ name: 'Bob' });

    const event1 = await createTestEvent({ eventCode: 'EVT-1', name: 'First Concert' });
    const event2 = await createTestEvent({ eventCode: 'EVT-2', name: 'Second Conference' });

    await Booking.create({
      user: alice._id,
      event: event1._id,
      tickets: 2,
      totalPrice: 100,
      bookingDate: new Date('2026-06-01T09:00:00.000Z'),
      status: 'confirmed',
    });

    await Booking.create({
      user: bob._id,
      event: event1._id,
      tickets: 1,
      totalPrice: 50,
      bookingDate: new Date('2026-06-01T09:30:00.000Z'),
      status: 'confirmed',
    });

    await Booking.create({
      user: alice._id,
      event: event2._id,
      tickets: 3,
      totalPrice: 150,
      bookingDate: new Date('2026-06-01T09:45:00.000Z'),
      status: 'confirmed',
    });

    const response = await request(app)
      .get('/api/bookings/me')
      .set('Authorization', `Bearer ${aliceToken}`);

    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(2);
    expect(response.body.data[0].event.eventCode).toBe('EVT-2');
    expect(response.body.data[0].event.name).toBe('Second Conference');
    expect(response.body.data[1].event.eventCode).toBe('EVT-1');
    expect(response.body.data.every((b) => b.user === alice._id.toString())).toBe(true);
  });
});

