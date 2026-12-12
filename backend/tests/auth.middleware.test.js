import { afterAll, beforeAll, beforeEach, describe, expect, it } from '@jest/globals';
import express from 'express';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import authenticate from '../src/middleware/auth.middleware.js';
import authorizeRoles from '../src/middleware/role.middleware.js';
import errorHandler from '../src/middleware/error.middleware.js';
import User from '../src/models/User.js';
import { signAuthToken } from '../src/services/auth.service.js';
import { clearDatabase, connectTestDB, disconnectTestDB } from './helpers/db.helper.js';

const buildProtectedApp = () => {
  const testApp = express();
  testApp.get('/protected', authenticate, (req, res) => {
    res.status(200).json({ success: true, user: req.user });
  });
  testApp.get('/admin-only', authenticate, authorizeRoles('admin'), (req, res) => {
    res.status(200).json({ success: true, role: req.user.role });
  });
  testApp.get('/unauthed-role-check', authorizeRoles('admin'), (_req, res) => {
    res.status(200).json({ success: true });
  });
  testApp.use(errorHandler);
  return testApp;
};

describe('Auth & Role Middleware', () => {
  const testApp = buildProtectedApp();

  beforeAll(async () => {
    await connectTestDB();
  });

  beforeEach(async () => {
    await clearDatabase();
  });

  afterAll(async () => {
    await disconnectTestDB();
  });

  it('rejects requests without an Authorization header with 401', async () => {
    const response = await request(testApp).get('/protected');

    expect(response.status).toBe(401);
    expect(response.body.success).toBe(false);
  });

  it('rejects malformed Authorization headers with 401', async () => {
    const response = await request(testApp)
      .get('/protected')
      .set('Authorization', 'Token not-a-bearer-token');

    expect(response.status).toBe(401);
    expect(response.body.success).toBe(false);

    const emptyBearerRes = await request(testApp)
      .get('/protected')
      .set('Authorization', 'Bearer   ');

    expect(emptyBearerRes.status).toBe(401);
  });

  it('rejects invalid or tampered JWTs with 401', async () => {
    const response = await request(testApp)
      .get('/protected')
      .set('Authorization', 'Bearer invalid.jwt.token');

    expect(response.status).toBe(401);
    expect(response.body.success).toBe(false);
  });

  it('rejects expired JWTs with 401', async () => {
    const user = await User.create({
      name: 'Expired User',
      email: 'expired@example.com',
      password: 'Password123!',
    });

    const expiredToken = jwt.sign(
      { sub: user._id.toString(), email: user.email, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: '-10s' }
    );

    const response = await request(testApp)
      .get('/protected')
      .set('Authorization', `Bearer ${expiredToken}`);

    expect(response.status).toBe(401);
    expect(response.body.success).toBe(false);
  });

  it('rejects tokens whose user no longer exists in the database with 401', async () => {
    const user = await User.create({
      name: 'Deleted User',
      email: 'deleted@example.com',
      password: 'Password123!',
    });
    const token = signAuthToken(user);
    await User.deleteOne({ _id: user._id });

    const response = await request(testApp)
      .get('/protected')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(401);
  });

  it('attaches authenticated user without password for valid JWT', async () => {
    const user = await User.create({
      name: 'Valid User',
      email: 'valid@example.com',
      password: 'Password123!',
      role: 'user',
    });
    const token = signAuthToken(user);

    const response = await request(testApp)
      .get('/protected')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.user.email).toBe('valid@example.com');
    expect(response.body.user.password).toBeUndefined();
  });

  it('returns 403 when a non-admin user accesses an admin-only route', async () => {
    const user = await User.create({
      name: 'Regular User',
      email: 'user@example.com',
      password: 'Password123!',
      role: 'user',
    });
    const token = signAuthToken(user);

    const response = await request(testApp)
      .get('/admin-only')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(403);
    expect(response.body.success).toBe(false);
  });

  it('allows admin users to access an admin-only route', async () => {
    const admin = await User.create({
      name: 'Admin User',
      email: 'admin@example.com',
      password: 'Password123!',
      role: 'admin',
    });
    const token = signAuthToken(admin);

    const response = await request(testApp)
      .get('/admin-only')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.role).toBe('admin');
  });

  it('returns 401 if authorizeRoles is invoked without req.user', async () => {
    const response = await request(testApp).get('/unauthed-role-check');

    expect(response.status).toBe(401);
    expect(response.body.success).toBe(false);
  });
});

