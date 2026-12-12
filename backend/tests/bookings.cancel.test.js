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

describe('POST /api/bookings/:id/cancel', () => {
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
    const id = new mongoose.Types.ObjectId();
    const response = await request(app).post(`/api/bookings/${id}/cancel`);
    expect(response.status).toBe(401);
  });

  it('returns 400 for invalid ObjectId and 404 for nonexistent booking', async () => {
    const { token } = await createTestUser();

    const badRes = await request(app)
      .post('/api/bookings/bad-id/cancel')
      .set('Authorization', `Bearer ${token}`);
    expect(badRes.status).toBe(400);

    const missingId = new mongoose.Types.ObjectId();
    const notFoundRes = await request(app)
      .post(`/api/bookings/${missingId}/cancel`)
      .set('Authorization', `Bearer ${token}`);
    expect(notFoundRes.status).toBe(404);
  });

  it('forbids cancelling another user booking with 403 (even for admin)', async () => {
    const { user: owner } = await createTestUser({ name: 'Owner' });
    const { token: otherToken } = await createTestUser({ name: 'Other' });
    const { token: adminToken } = await createTestAdmin();
    const event = await createTestEvent({ seatsAvailable: 8 });

    const booking = await Booking.create({
      user: owner._id,
      event: event._id,
      tickets: 2,
      totalPrice: 100,
      status: 'confirmed',
    });

    const otherRes = await request(app)
      .post(`/api/bookings/${booking._id}/cancel`)
      .set('Authorization', `Bearer ${otherToken}`);
    expect(otherRes.status).toBe(403);

    const adminRes = await request(app)
      .post(`/api/bookings/${booking._id}/cancel`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(adminRes.status).toBe(403);

    expect((await Event.findById(event._id)).seatsAvailable).toBe(8);
  });

  it('cancels confirmed booking before event starts and refunds seats', async () => {
    const { token } = await createTestUser();
    const event = await createTestEvent({
      date: new Date('2026-06-10T18:00:00.000Z'),
      ticketPrice: 40,
      seatsAvailable: 10,
    });

    const bookRes = await request(app)
      .post(`/api/events/${event._id}/book`)
      .set('Authorization', `Bearer ${token}`)
      .send({ tickets: 3 });

    const bookingId = bookRes.body.data._id;
    expect((await Event.findById(event._id)).seatsAvailable).toBe(7);

    const cancelRes = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${token}`);

    expect(cancelRes.status).toBe(200);
    expect(cancelRes.body.success).toBe(true);
    expect(cancelRes.body.data.status).toBe('cancelled');

    const refreshedEvent = await Event.findById(event._id);
    expect(refreshedEvent.seatsAvailable).toBe(10);
  });

  it('rejects cancellation after event has started without refunding seats', async () => {
    const { user, token } = await createTestUser();
    const event = await createTestEvent({
      date: new Date('2026-06-05T18:00:00.000Z'),
      seatsAvailable: 5,
    });

    const booking = await Booking.create({
      user: user._id,
      event: event._id,
      tickets: 2,
      totalPrice: 100,
      status: 'confirmed',
    });

    setClock(new Date('2026-06-05T18:00:00.000Z'));

    const cancelRes = await request(app)
      .post(`/api/bookings/${booking._id}/cancel`)
      .set('Authorization', `Bearer ${token}`);

    expect(cancelRes.status).toBe(400);
    expect(cancelRes.body.message).toMatch(/started|past/i);
    expect((await Event.findById(event._id)).seatsAvailable).toBe(5);
  });

  it('rejects double cancellation and prevents double-refunding under concurrency', async () => {
    const { user, token } = await createTestUser();
    const event = await createTestEvent({ seatsAvailable: 7 });

    const booking = await Booking.create({
      user: user._id,
      event: event._id,
      tickets: 3,
      totalPrice: 150,
      status: 'confirmed',
    });

    const responses = await Promise.all([
      request(app)
        .post(`/api/bookings/${booking._id}/cancel`)
        .set('Authorization', `Bearer ${token}`),
      request(app)
        .post(`/api/bookings/${booking._id}/cancel`)
        .set('Authorization', `Bearer ${token}`),
      request(app)
        .post(`/api/bookings/${booking._id}/cancel`)
        .set('Authorization', `Bearer ${token}`),
    ]);

    const successes = responses.filter((r) => r.status === 200);
    const conflicts = responses.filter((r) => r.status === 409);

    expect(successes.length).toBe(1);
    expect(conflicts.length).toBe(2);

    const refreshedEvent = await Event.findById(event._id);
    expect(refreshedEvent.seatsAvailable).toBe(10);

    const secondCancel = await request(app)
      .post(`/api/bookings/${booking._id}/cancel`)
      .set('Authorization', `Bearer ${token}`);
    expect(secondCancel.status).toBe(409);
  });

  it('rolls back booking status to confirmed if seat refund fails', async () => {
    const { user, token } = await createTestUser();
    const event = await createTestEvent({ seatsAvailable: 5 });

    const booking = await Booking.create({
      user: user._id,
      event: event._id,
      tickets: 2,
      totalPrice: 100,
      status: 'confirmed',
    });

    jest.spyOn(Event, 'updateOne').mockRejectedValueOnce(new Error('Refund DB failure'));

    const res = await request(app)
      .post(`/api/bookings/${booking._id}/cancel`)
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(500);
    const refreshedBooking = await Booking.findById(booking._id);
    expect(refreshedBooking.status).toBe('confirmed');
  });
});

