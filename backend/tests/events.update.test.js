import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from '@jest/globals';
import mongoose from 'mongoose';
import request from 'supertest';
import app from '../src/app.js';
import { resetClock, setClock } from '../src/utils/clock.js';
import { createTestAdmin, createTestUser } from './helpers/auth.helper.js';
import { clearDatabase, connectTestDB, disconnectTestDB } from './helpers/db.helper.js';
import { createTestEvent } from './helpers/event.helper.js';

describe('PUT /api/events/:id', () => {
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

  it('requires admin role (401 unauthenticated, 403 non-admin)', async () => {
    const event = await createTestEvent();
    const { token: userToken } = await createTestUser();

    const unauthRes = await request(app)
      .put(`/api/events/${event._id}`)
      .send({ name: 'Updated' });
    expect(unauthRes.status).toBe(401);

    const userRes = await request(app)
      .put(`/api/events/${event._id}`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ name: 'Updated' });
    expect(userRes.status).toBe(403);
  });

  it('allows admin partial update and keeps same eventCode allowed', async () => {
    const { token: adminToken } = await createTestAdmin();
    const event = await createTestEvent({
      eventCode: 'EVT-100',
      name: 'Original Name',
      ticketPrice: 50,
      seatsAvailable: 40,
    });

    const response = await request(app)
      .put(`/api/events/${event._id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'evt-100',
        name: 'Updated Name',
        ticketPrice: 75,
      });

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.data.eventCode).toBe('EVT-100');
    expect(response.body.data.name).toBe('Updated Name');
    expect(response.body.data.ticketPrice).toBe(75);
    expect(response.body.data.seatsAvailable).toBe(40);
  });

  it('returns 400 for invalid ObjectId and 404 for nonexistent event', async () => {
    const { token: adminToken } = await createTestAdmin();

    const badIdRes = await request(app)
      .put('/api/events/not-valid-id')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Updated' });
    expect(badIdRes.status).toBe(400);

    const missingId = new mongoose.Types.ObjectId();
    const notFoundRes = await request(app)
      .put(`/api/events/${missingId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Updated' });
    expect(notFoundRes.status).toBe(404);
  });

  it('rejects duplicate eventCode belonging to another event with 409', async () => {
    const { token: adminToken } = await createTestAdmin();
    await createTestEvent({ eventCode: 'EVT-A' });
    const eventB = await createTestEvent({ eventCode: 'EVT-B' });

    const response = await request(app)
      .put(`/api/events/${eventB._id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ eventCode: 'EVT-A' });

    expect(response.status).toBe(409);
    expect(response.body.success).toBe(false);
  });

  it('rejects negative seatsAvailable, negative price, past date, or empty update body with 400', async () => {
    const { token: adminToken } = await createTestAdmin();
    const event = await createTestEvent();

    const emptyRes = await request(app)
      .put(`/api/events/${event._id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({});
    expect(emptyRes.status).toBe(400);

    const invalidRes = await request(app)
      .put(`/api/events/${event._id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        seatsAvailable: -5,
        ticketPrice: -1,
        date: '2026-05-01T10:00:00.000Z',
      });
    expect(invalidRes.status).toBe(400);
  });
});

