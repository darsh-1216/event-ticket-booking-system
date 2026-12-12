import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, jest } from '@jest/globals';
import mongoose from 'mongoose';
import request from 'supertest';
import app from '../src/app.js';
import Booking from '../src/models/Booking.js';
import Event from '../src/models/Event.js';
import { resetClock, setClock } from '../src/utils/clock.js';
import { createTestAdmin, createTestUser } from './helpers/auth.helper.js';
import { clearDatabase, connectTestDB, disconnectTestDB } from './helpers/db.helper.js';
import { createTestEvent } from './helpers/event.helper.js';

describe('POST /api/events/:id/book', () => {
  const fixedNow = new Date('2026-06-01T10:00:00.000Z');

  beforeAll(async () => {
    await connectTestDB();
  });

  beforeEach(async () => {
    await clearDatabase();
    setClock(fixedNow);
  });

  afterEach(() => {
    jest.restoreAllMocks();
    resetClock();
  });

  afterAll(async () => {
    await disconnectTestDB();
  });

  it('requires authentication (401 without token)', async () => {
    const event = await createTestEvent();
    const response = await request(app)
      .post(`/api/events/${event._id}/book`)
      .send({ tickets: 1 });

    expect(response.status).toBe(401);
  });

  it('creates a confirmed booking, decrements seatsAvailable, and snapshots price', async () => {
    const { user, token } = await createTestUser();
    const { token: adminToken } = await createTestAdmin();
    const event = await createTestEvent({ ticketPrice: 45, seatsAvailable: 10 });

    const response = await request(app)
      .post(`/api/events/${event._id}/book`)
      .set('Authorization', `Bearer ${token}`)
      .send({ tickets: 3 });

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.data).toMatchObject({
      user: user._id.toString(),
      event: event._id.toString(),
      tickets: 3,
      totalPrice: 135,
      status: 'confirmed',
    });
    expect(response.body.data.bookingDate).toBeDefined();

    const updatedEvent = await Event.findById(event._id);
    expect(updatedEvent.seatsAvailable).toBe(7);

    // Changing event ticketPrice later must NOT alter existing booking totalPrice
    await request(app)
      .put(`/api/events/${event._id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ ticketPrice: 100 });

    const savedBooking = await Booking.findById(response.body.data._id);
    expect(savedBooking.totalPrice).toBe(135);
  });

  it('allows booking all remaining seats exactly down to 0', async () => {
    const { token } = await createTestUser();
    const event = await createTestEvent({ ticketPrice: 30, seatsAvailable: 4 });

    const response = await request(app)
      .post(`/api/events/${event._id}/book`)
      .set('Authorization', `Bearer ${token}`)
      .send({ tickets: 4 });

    expect(response.status).toBe(201);
    const updatedEvent = await Event.findById(event._id);
    expect(updatedEvent.seatsAvailable).toBe(0);
  });

  it('rejects invalid ticket counts (0, negative, decimal, string, null, missing) without changing seats', async () => {
    const { token } = await createTestUser();
    const event = await createTestEvent({ seatsAvailable: 8 });

    const invalidPayloads = [
      { tickets: 0 },
      { tickets: -2 },
      { tickets: 1.5 },
      { tickets: '2' },
      { tickets: null },
      {},
    ];

    for (const payload of invalidPayloads) {
      const res = await request(app)
        .post(`/api/events/${event._id}/book`)
        .set('Authorization', `Bearer ${token}`)
        .send(payload);
      expect(res.status).toBe(400);
    }

    const unchanged = await Event.findById(event._id);
    expect(unchanged.seatsAvailable).toBe(8);
  });

  it('rejects booking when requested tickets exceed available seats or event is sold out', async () => {
    const { token } = await createTestUser();
    const event = await createTestEvent({ seatsAvailable: 2 });

    const tooManyRes = await request(app)
      .post(`/api/events/${event._id}/book`)
      .set('Authorization', `Bearer ${token}`)
      .send({ tickets: 3 });

    expect(tooManyRes.status).toBe(409);
    expect((await Event.findById(event._id)).seatsAvailable).toBe(2);

    const soldOutEvent = await createTestEvent({ seatsAvailable: 0 });
    const soldOutRes = await request(app)
      .post(`/api/events/${soldOutEvent._id}/book`)
      .set('Authorization', `Bearer ${token}`)
      .send({ tickets: 1 });

    expect(soldOutRes.status).toBe(409);
  });

  it('rejects booking for past or already started events without changing seats', async () => {
    const { token } = await createTestUser();
    const pastEvent = await createTestEvent({
      date: new Date('2026-06-01T09:59:59.000Z'),
      seatsAvailable: 10,
    });

    const response = await request(app)
      .post(`/api/events/${pastEvent._id}/book`)
      .set('Authorization', `Bearer ${token}`)
      .send({ tickets: 1 });

    expect(response.status).toBe(400);
    expect(response.body.message).toMatch(/past|started/i);
    expect((await Event.findById(pastEvent._id)).seatsAvailable).toBe(10);
  });

  it('returns 400 for invalid ObjectId and 404 for nonexistent event', async () => {
    const { token } = await createTestUser();

    const badIdRes = await request(app)
      .post('/api/events/not-an-id/book')
      .set('Authorization', `Bearer ${token}`)
      .send({ tickets: 1 });
    expect(badIdRes.status).toBe(400);

    const missingId = new mongoose.Types.ObjectId();
    const notFoundRes = await request(app)
      .post(`/api/events/${missingId}/book`)
      .set('Authorization', `Bearer ${token}`)
      .send({ tickets: 1 });
    expect(notFoundRes.status).toBe(404);
  });

  it('prevents overselling under concurrent booking requests', async () => {
    const event = await createTestEvent({ ticketPrice: 25, seatsAvailable: 5 });
    const users = await Promise.all(Array.from({ length: 6 }, () => createTestUser()));

    const responses = await Promise.all(
      users.map(({ token }) =>
        request(app)
          .post(`/api/events/${event._id}/book`)
          .set('Authorization', `Bearer ${token}`)
          .send({ tickets: 2 })
      )
    );

    const successes = responses.filter((r) => r.status === 201);
    const conflicts = responses.filter((r) => r.status === 409);

    expect(successes.length).toBe(2);
    expect(conflicts.length).toBe(4);

    const refreshedEvent = await Event.findById(event._id);
    expect(refreshedEvent.seatsAvailable).toBe(1);

    const bookingsCount = await Booking.countDocuments({
      event: event._id,
      status: 'confirmed',
    });
    expect(bookingsCount).toBe(2);
  });

  it('rolls back decremented seats if booking record creation fails', async () => {
    const { token } = await createTestUser();
    const event = await createTestEvent({ seatsAvailable: 10 });

    jest.spyOn(Booking, 'create').mockRejectedValueOnce(new Error('Simulated DB write failure'));

    const response = await request(app)
      .post(`/api/events/${event._id}/book`)
      .set('Authorization', `Bearer ${token}`)
      .send({ tickets: 4 });

    expect(response.status).toBe(500);

    const refreshedEvent = await Event.findById(event._id);
    expect(refreshedEvent.seatsAvailable).toBe(10);
  });
});

