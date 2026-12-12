import { afterAll, beforeAll, beforeEach, describe, expect, it } from '@jest/globals';
import mongoose from 'mongoose';
import request from 'supertest';
import app from '../src/app.js';
import Booking from '../src/models/Booking.js';
import Event from '../src/models/Event.js';
import { createTestAdmin, createTestUser } from './helpers/auth.helper.js';
import { clearDatabase, connectTestDB, disconnectTestDB } from './helpers/db.helper.js';
import { createTestEvent } from './helpers/event.helper.js';

describe('DELETE /api/events/:id', () => {
  beforeAll(async () => {
    await connectTestDB();
  });

  beforeEach(async () => {
    await clearDatabase();
  });

  afterAll(async () => {
    await disconnectTestDB();
  });

  it('requires admin role (401 unauthenticated, 403 non-admin)', async () => {
    const event = await createTestEvent();
    const { token: userToken } = await createTestUser();

    const unauthRes = await request(app).delete(`/api/events/${event._id}`);
    expect(unauthRes.status).toBe(401);

    const userRes = await request(app)
      .delete(`/api/events/${event._id}`)
      .set('Authorization', `Bearer ${userToken}`);
    expect(userRes.status).toBe(403);
  });

  it('returns 400 for invalid ObjectId and 404 for nonexistent event', async () => {
    const { token: adminToken } = await createTestAdmin();

    const badIdRes = await request(app)
      .delete('/api/events/not-valid-id')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(badIdRes.status).toBe(400);

    const missingId = new mongoose.Types.ObjectId();
    const notFoundRes = await request(app)
      .delete(`/api/events/${missingId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(notFoundRes.status).toBe(404);
  });

  it('deletes an event when it has no bookings or only cancelled bookings', async () => {
    const { token: adminToken } = await createTestAdmin();
    const { user } = await createTestUser();
    const event = await createTestEvent();

    await Booking.create({
      user: user._id,
      event: event._id,
      tickets: 2,
      totalPrice: 100,
      status: 'cancelled',
    });

    const response = await request(app)
      .delete(`/api/events/${event._id}`)
      .set('Authorization', `Bearer ${adminToken}`);

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);

    const deleted = await Event.findById(event._id);
    expect(deleted).toBeNull();
  });

  it('blocks deletion with 409 Conflict when confirmed bookings exist', async () => {
    const { token: adminToken } = await createTestAdmin();
    const { user } = await createTestUser();
    const event = await createTestEvent();

    await Booking.create({
      user: user._id,
      event: event._id,
      tickets: 1,
      totalPrice: 50,
      status: 'confirmed',
    });

    const response = await request(app)
      .delete(`/api/events/${event._id}`)
      .set('Authorization', `Bearer ${adminToken}`);

    expect(response.status).toBe(409);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toMatch(/confirmed booking/i);

    const stillExists = await Event.findById(event._id);
    expect(stillExists).not.toBeNull();
  });
});

