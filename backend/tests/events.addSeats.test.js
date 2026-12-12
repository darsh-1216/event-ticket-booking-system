import { afterAll, beforeAll, beforeEach, describe, expect, it } from '@jest/globals';
import mongoose from 'mongoose';
import request from 'supertest';
import app from '../src/app.js';
import Event from '../src/models/Event.js';
import { createTestAdmin, createTestUser } from './helpers/auth.helper.js';
import { clearDatabase, connectTestDB, disconnectTestDB } from './helpers/db.helper.js';
import { createTestEvent } from './helpers/event.helper.js';

describe('POST /api/events/:id/add-seats', () => {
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
    const event = await createTestEvent({ seatsAvailable: 10 });
    const { token: userToken } = await createTestUser();

    const unauthRes = await request(app)
      .post(`/api/events/${event._id}/add-seats`)
      .send({ seats: 20 });
    expect(unauthRes.status).toBe(401);

    const userRes = await request(app)
      .post(`/api/events/${event._id}/add-seats`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ seats: 20 });
    expect(userRes.status).toBe(403);
  });

  it('atomically increments seatsAvailable for valid whole number >= 1', async () => {
    const { token: adminToken } = await createTestAdmin();
    const event = await createTestEvent({ seatsAvailable: 10 });

    const response = await request(app)
      .post(`/api/events/${event._id}/add-seats`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ seats: 50 });

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.data.seatsAvailable).toBe(60);

    const updated = await Event.findById(event._id);
    expect(updated.seatsAvailable).toBe(60);
  });

  it('rejects 0, negative, decimal, string, null, and missing seats without modifying DB', async () => {
    const { token: adminToken } = await createTestAdmin();
    const event = await createTestEvent({ seatsAvailable: 15 });

    const invalidPayloads = [
      { seats: 0 },
      { seats: -10 },
      { seats: 2.5 },
      { seats: '10' },
      { seats: null },
      {},
    ];

    for (const payload of invalidPayloads) {
      const res = await request(app)
        .post(`/api/events/${event._id}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send(payload);
      expect(res.status).toBe(400);
    }

    const unchanged = await Event.findById(event._id);
    expect(unchanged.seatsAvailable).toBe(15);
  });

  it('returns 400 for invalid ObjectId and 404 for nonexistent event', async () => {
    const { token: adminToken } = await createTestAdmin();

    const badIdRes = await request(app)
      .post('/api/events/bad-id/add-seats')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ seats: 10 });
    expect(badIdRes.status).toBe(400);

    const missingId = new mongoose.Types.ObjectId();
    const notFoundRes = await request(app)
      .post(`/api/events/${missingId}/add-seats`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ seats: 10 });
    expect(notFoundRes.status).toBe(404);
  });
});

