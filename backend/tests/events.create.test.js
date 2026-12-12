import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from '@jest/globals';
import request from 'supertest';
import app from '../src/app.js';
import Event from '../src/models/Event.js';
import { resetClock, setClock } from '../src/utils/clock.js';
import { createTestAdmin, createTestUser } from './helpers/auth.helper.js';
import { clearDatabase, connectTestDB, disconnectTestDB } from './helpers/db.helper.js';

describe('POST /api/events', () => {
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

  const validEventPayload = () => ({
    eventCode: 'EVT-2026-01',
    name: 'Summer Rock Concert',
    venue: 'Madison Arena',
    category: 'concert',
    date: '2026-07-15T19:30:00.000Z',
    ticketPrice: 75,
    seatsAvailable: 120,
  });

  it('allows admin to create an event and enforces unique eventCode index', async () => {
    const { token: adminToken } = await createTestAdmin();

    const response = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(validEventPayload());

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.data).toMatchObject({
      eventCode: 'EVT-2026-01',
      name: 'Summer Rock Concert',
      venue: 'Madison Arena',
      category: 'concert',
      ticketPrice: 75,
      seatsAvailable: 120,
    });
    expect(response.body.data._id || response.body.data.id).toBeDefined();

    const indexes = await Event.collection.indexes();
    const codeIndex = indexes.find((idx) => idx.key?.eventCode === 1);
    expect(codeIndex?.unique).toBe(true);
  });

  it('rejects unauthenticated requests with 401', async () => {
    const response = await request(app).post('/api/events').send(validEventPayload());

    expect(response.status).toBe(401);
  });

  it('rejects non-admin users with 403', async () => {
    const { token: userToken } = await createTestUser();

    const response = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${userToken}`)
      .send(validEventPayload());

    expect(response.status).toBe(403);
  });

  it('rejects duplicate eventCode with 409 Conflict (case-insensitive)', async () => {
    const { token: adminToken } = await createTestAdmin();

    await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(validEventPayload());

    const duplicateRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ ...validEventPayload(), eventCode: 'evt-2026-01', name: 'Other Event' });

    expect(duplicateRes.status).toBe(409);
    expect(duplicateRes.body.success).toBe(false);
    expect(duplicateRes.body.message).toMatch(/eventCode|code|exists/i);
  });

  it('rejects invalid category, negative price, non-integer seats, and past dates with 400', async () => {
    const { token: adminToken } = await createTestAdmin();

    const response = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: '',
        name: '',
        venue: '',
        category: 'festival',
        date: '2026-05-01T10:00:00.000Z',
        ticketPrice: -10,
        seatsAvailable: 10.5,
      });

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
    expect(Array.isArray(response.body.errors)).toBe(true);
    expect(response.body.errors.length).toBeGreaterThanOrEqual(5);
  });

  it('allows ticketPrice 0 (free event) and seatsAvailable 0', async () => {
    const { token: adminToken } = await createTestAdmin();

    const response = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        ...validEventPayload(),
        eventCode: 'FREE-001',
        ticketPrice: 0,
        seatsAvailable: 0,
      });

    expect(response.status).toBe(201);
    expect(response.body.data.ticketPrice).toBe(0);
    expect(response.body.data.seatsAvailable).toBe(0);
  });
});

