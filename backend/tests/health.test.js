import { afterAll, beforeAll, describe, expect, it } from '@jest/globals';
import mongoose from 'mongoose';
import request from 'supertest';
import app from '../src/app.js';
import connectDatabase, { disconnectDatabase } from '../src/config/database.js';

describe('GET /api/health', () => {
  beforeAll(async () => {
    await connectDatabase();
  });

  afterAll(async () => {
    await disconnectDatabase();
  });

  it('connects to the dedicated test database', () => {
    expect(process.env.NODE_ENV).toBe('test');
    expect(mongoose.connection.readyState).toBe(1);
    expect(mongoose.connection.name).toBe('event_ticket_booking_test');
  });

  it('returns 200 and a health status JSON payload', async () => {
    const response = await request(app).get('/api/health');

    expect(response.status).toBe(200);
    expect(response.headers['content-type']).toMatch(/application\/json/);
    expect(response.body).toEqual({
      status: 'ok',
      message: 'Event Ticket Booking System API is running',
    });
  });
});

