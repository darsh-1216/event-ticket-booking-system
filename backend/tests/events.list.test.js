import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from '@jest/globals';
import request from 'supertest';
import app from '../src/app.js';
import { resetClock, setClock } from '../src/utils/clock.js';
import { createTestUser } from './helpers/auth.helper.js';
import { clearDatabase, connectTestDB, disconnectTestDB } from './helpers/db.helper.js';
import { createTestEvent } from './helpers/event.helper.js';

describe('GET /api/events', () => {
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
    const response = await request(app).get('/api/events');

    expect(response.status).toBe(401);
  });

  it('lists only upcoming events sorted by date ascending and excludes past events', async () => {
    const { token } = await createTestUser();

    await createTestEvent({
      eventCode: 'PAST-1',
      name: 'Past Event',
      date: new Date('2026-05-31T23:59:59.000Z'),
    });
    await createTestEvent({
      eventCode: 'NOW-1',
      name: 'Happening Exact Now',
      date: new Date('2026-06-01T10:00:00.000Z'),
    });
    await createTestEvent({
      eventCode: 'FUT-2',
      name: 'Later Event',
      date: new Date('2026-06-15T10:00:00.000Z'),
    });
    await createTestEvent({
      eventCode: 'FUT-1',
      name: 'Sooner Event',
      date: new Date('2026-06-05T10:00:00.000Z'),
    });

    const response = await request(app)
      .get('/api/events')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.data.map((e) => e.eventCode)).toEqual(['FUT-1', 'FUT-2']);
    expect(response.body.pagination).toEqual({
      page: 1,
      limit: 12,
      total: 2,
      totalPages: 1,
    });
  });

  it('supports pagination with page and limit query params', async () => {
    const { token } = await createTestUser();

    for (let i = 1; i <= 5; i += 1) {
      await createTestEvent({
        eventCode: `EVT-${i}`,
        name: `Event ${i}`,
        date: new Date(fixedNow.getTime() + i * 24 * 60 * 60 * 1000),
      });
    }

    const response = await request(app)
      .get('/api/events?page=2&limit=2')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.data.map((e) => e.eventCode)).toEqual(['EVT-3', 'EVT-4']);
    expect(response.body.pagination).toEqual({
      page: 2,
      limit: 2,
      total: 5,
      totalPages: 3,
    });
  });

  it('rejects invalid pagination parameters with 400', async () => {
    const { token } = await createTestUser();

    const response = await request(app)
      .get('/api/events?page=0&limit=-5')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
  });
});

