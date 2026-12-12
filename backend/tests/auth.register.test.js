import { afterAll, beforeAll, beforeEach, describe, expect, it } from '@jest/globals';
import request from 'supertest';
import app from '../src/app.js';
import User from '../src/models/User.js';
import { clearDatabase, connectTestDB, disconnectTestDB } from './helpers/db.helper.js';

describe('POST /api/auth/register', () => {
  beforeAll(async () => {
    await connectTestDB();
  });

  beforeEach(async () => {
    await clearDatabase();
  });

  afterAll(async () => {
    await disconnectTestDB();
  });

  it('registers a new user, hashes password, and returns token without leaking password', async () => {
    const response = await request(app).post('/api/auth/register').send({
      name: 'Alice Johnson',
      email: 'alice@example.com',
      password: 'Password123!',
    });

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.data.token).toEqual(expect.any(String));
    expect(response.body.data.user).toEqual({
      id: expect.any(String),
      name: 'Alice Johnson',
      email: 'alice@example.com',
      role: 'user',
    });
    expect(response.body.data.user.password).toBeUndefined();

    const savedUser = await User.findOne({ email: 'alice@example.com' }).select('+password');
    expect(savedUser).not.toBeNull();
    expect(savedUser.password).not.toBe('Password123!');
    expect(savedUser.password.startsWith('$2')).toBe(true);
  });

  it('normalizes email (trims whitespace and lowercases)', async () => {
    const response = await request(app).post('/api/auth/register').send({
      name: '  Bob Smith  ',
      email: '  BOB.Smith@Example.COM  ',
      password: 'Password123!',
    });

    expect(response.status).toBe(201);
    expect(response.body.data.user.name).toBe('Bob Smith');
    expect(response.body.data.user.email).toBe('bob.smith@example.com');
  });

  it('forces role to user even if client attempts to self-assign admin', async () => {
    const response = await request(app).post('/api/auth/register').send({
      name: 'Mallory',
      email: 'mallory@example.com',
      password: 'Password123!',
      role: 'admin',
    });

    expect(response.status).toBe(201);
    expect(response.body.data.user.role).toBe('user');

    const savedUser = await User.findOne({ email: 'mallory@example.com' });
    expect(savedUser.role).toBe('user');
  });

  it('rejects duplicate email with 409 Conflict (case-insensitive)', async () => {
    await request(app).post('/api/auth/register').send({
      name: 'First User',
      email: 'dup@example.com',
      password: 'Password123!',
    });

    const duplicateResponse = await request(app).post('/api/auth/register').send({
      name: 'Second User',
      email: 'DUP@Example.COM',
      password: 'Password123!',
    });

    expect(duplicateResponse.status).toBe(409);
    expect(duplicateResponse.body.success).toBe(false);
    expect(duplicateResponse.body.message).toMatch(/already/i);
  });

  it('rejects missing fields, invalid email, and weak password with 400', async () => {
    const response = await request(app).post('/api/auth/register').send({
      name: '',
      email: 'not-an-email',
      password: '123',
    });

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
    expect(Array.isArray(response.body.errors)).toBe(true);
    expect(response.body.errors.length).toBeGreaterThanOrEqual(3);
  });

  it('does not create an orphaned user if JWT_SECRET is missing', async () => {
    const originalSecret = process.env.JWT_SECRET;
    delete process.env.JWT_SECRET;

    try {
      const response = await request(app).post('/api/auth/register').send({
        name: 'No Secret User',
        email: 'nosecret@example.com',
        password: 'Password123!',
      });

      expect(response.status).toBe(500);
      const saved = await User.findOne({ email: 'nosecret@example.com' });
      expect(saved).toBeNull();
    } finally {
      process.env.JWT_SECRET = originalSecret;
    }
  });
});

