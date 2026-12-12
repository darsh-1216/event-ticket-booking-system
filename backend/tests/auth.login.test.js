import { afterAll, beforeAll, beforeEach, describe, expect, it } from '@jest/globals';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import app from '../src/app.js';
import User from '../src/models/User.js';
import { clearDatabase, connectTestDB, disconnectTestDB } from './helpers/db.helper.js';

describe('POST /api/auth/login', () => {
  beforeAll(async () => {
    await connectTestDB();
  });

  beforeEach(async () => {
    await clearDatabase();
    await User.create({
      name: 'Jane Doe',
      email: 'jane@example.com',
      password: 'Password123!',
      role: 'user',
    });
  });

  afterAll(async () => {
    await disconnectTestDB();
  });

  it('logs in a user with valid credentials and returns a JWT with sub, email, and role', async () => {
    const response = await request(app).post('/api/auth/login').send({
      email: '  JANE@Example.COM ',
      password: 'Password123!',
    });

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.data.user).toEqual({
      id: expect.any(String),
      name: 'Jane Doe',
      email: 'jane@example.com',
      role: 'user',
    });
    expect(response.body.data.user.password).toBeUndefined();

    const decoded = jwt.verify(response.body.data.token, process.env.JWT_SECRET);
    expect(decoded.sub).toBe(response.body.data.user.id);
    expect(decoded.email).toBe('jane@example.com');
    expect(decoded.role).toBe('user');
    expect(decoded.exp).toBeDefined();
  });

  it('returns 401 with the same generic message for wrong password and unknown email', async () => {
    const wrongPasswordRes = await request(app).post('/api/auth/login').send({
      email: 'jane@example.com',
      password: 'WrongPassword1!',
    });

    const unknownEmailRes = await request(app).post('/api/auth/login').send({
      email: 'nobody@example.com',
      password: 'Password123!',
    });

    expect(wrongPasswordRes.status).toBe(401);
    expect(unknownEmailRes.status).toBe(401);
    expect(wrongPasswordRes.body.success).toBe(false);
    expect(unknownEmailRes.body.success).toBe(false);
    expect(wrongPasswordRes.body.message).toBe('Invalid email or password');
    expect(unknownEmailRes.body.message).toBe('Invalid email or password');
  });

  it('returns 400 when email or password is missing or invalid', async () => {
    const response = await request(app).post('/api/auth/login').send({
      email: 'invalid-email',
      password: '',
    });

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
    expect(Array.isArray(response.body.errors)).toBe(true);
  });
});

