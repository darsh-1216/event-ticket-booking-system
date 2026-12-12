import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from '@jest/globals';
import request from 'supertest';
import app from '../src/app.js';
import { resetClock, setClock } from '../src/utils/clock.js';
import { createTestUser } from './helpers/auth.helper.js';
import { clearDatabase, connectTestDB, disconnectTestDB } from './helpers/db.helper.js';
import { createTestEvent } from './helpers/event.helper.js';

describe('GET /api/events/search', () => {
  const fixedNow = new Date('2026-06-01T10:00:00.000Z');

  beforeAll(async () => {
    await connectTestDB();
  });

  beforeEach(async () => {
    await clearDatabase();
    setClock(fixedNow);

    await createTestEvent({
      eventCode: 'PAST-ROCK',
      name: 'Past Rock Show',
      venue: 'Old Arena',
      category: 'concert',
      date: new Date('2026-05-20T18:00:00.000Z'),
      ticketPrice: 40,
    });
    await createTestEvent({
      eventCode: 'CON-01',
      name: 'Indie Rock Night [Live]',
      venue: 'Grand Arena',
      category: 'concert',
      date: new Date('2026-06-10T20:00:00.000Z'),
      ticketPrice: 60,
    });
    await createTestEvent({
      eventCode: 'CONF-01',
      name: 'JS Engineering Conf',
      venue: 'Tech Hub Center',
      category: 'conference',
      date: new Date('2026-06-20T09:00:00.000Z'),
      ticketPrice: 150,
    });
    await createTestEvent({
      eventCode: 'SPO-01',
      name: 'City Derby Finals',
      venue: 'National Stadium',
      category: 'sports',
      date: new Date('2026-07-05T17:00:00.000Z'),
      ticketPrice: 95,
    });
    await createTestEvent({
      eventCode: 'THE-01',
      name: 'Hamlet Stage Play',
      venue: 'Royal Theatre',
      category: 'theatre',
      date: new Date('2026-07-15T19:00:00.000Z'),
      ticketPrice: 45,
    });
  });

  afterEach(() => {
    resetClock();
  });

  afterAll(async () => {
    await disconnectTestDB();
  });

  it('requires authentication', async () => {
    const response = await request(app).get('/api/events/search');
    expect(response.status).toBe(401);
  });

  it('filters by name case-insensitively and escapes regex special characters', async () => {
    const { token } = await createTestUser();

    const partialRes = await request(app)
      .get('/api/events/search?name=rock')
      .set('Authorization', `Bearer ${token}`);

    expect(partialRes.status).toBe(200);
    expect(partialRes.body.data.map((e) => e.eventCode)).toEqual(['CON-01']);

    const regexCharRes = await request(app)
      .get('/api/events/search?name=%5BLive%5D')
      .set('Authorization', `Bearer ${token}`);

    expect(regexCharRes.status).toBe(200);
    expect(regexCharRes.body.data.map((e) => e.eventCode)).toEqual(['CON-01']);

    const wildcardInjectionRes = await request(app)
      .get('/api/events/search?name=.*')
      .set('Authorization', `Bearer ${token}`);

    expect(wildcardInjectionRes.status).toBe(200);
    expect(wildcardInjectionRes.body.data).toEqual([]);
  });

  it('filters by venue, category, date range, price range, and combined filters', async () => {
    const { token } = await createTestUser();

    const venueRes = await request(app)
      .get('/api/events/search?venue=stadium')
      .set('Authorization', `Bearer ${token}`);
    expect(venueRes.status).toBe(200);
    expect(venueRes.body.data.map((e) => e.eventCode)).toEqual(['SPO-01']);

    const categoryRes = await request(app)
      .get('/api/events/search?category=conference')
      .set('Authorization', `Bearer ${token}`);
    expect(categoryRes.status).toBe(200);
    expect(categoryRes.body.data.map((e) => e.eventCode)).toEqual(['CONF-01']);

    const dateRes = await request(app)
      .get('/api/events/search?startDate=2026-06-15T00:00:00.000Z&endDate=2026-07-06T00:00:00.000Z')
      .set('Authorization', `Bearer ${token}`);
    expect(dateRes.status).toBe(200);
    expect(dateRes.body.data.map((e) => e.eventCode)).toEqual(['CONF-01', 'SPO-01']);

    const priceRes = await request(app)
      .get('/api/events/search?minPrice=50&maxPrice=100')
      .set('Authorization', `Bearer ${token}`);
    expect(priceRes.status).toBe(200);
    expect(priceRes.body.data.map((e) => e.eventCode)).toEqual(['CON-01', 'SPO-01']);

    const combinedRes = await request(app)
      .get('/api/events/search?category=theatre&maxPrice=50&venue=royal')
      .set('Authorization', `Bearer ${token}`);
    expect(combinedRes.status).toBe(200);
    expect(combinedRes.body.data.map((e) => e.eventCode)).toEqual(['THE-01']);
  });

  it('rejects minPrice > maxPrice, startDate > endDate, invalid dates, and bad categories with 400', async () => {
    const { token } = await createTestUser();

    const badPriceRes = await request(app)
      .get('/api/events/search?minPrice=100&maxPrice=50')
      .set('Authorization', `Bearer ${token}`);
    expect(badPriceRes.status).toBe(400);

    const badDateOrderRes = await request(app)
      .get('/api/events/search?startDate=2026-08-01&endDate=2026-07-01')
      .set('Authorization', `Bearer ${token}`);
    expect(badDateOrderRes.status).toBe(400);

    const invalidDateRes = await request(app)
      .get('/api/events/search?startDate=not-a-date')
      .set('Authorization', `Bearer ${token}`);
    expect(invalidDateRes.status).toBe(400);

    const invalidCategoryRes = await request(app)
      .get('/api/events/search?category=opera')
      .set('Authorization', `Bearer ${token}`);
    expect(invalidCategoryRes.status).toBe(400);
  });
});

