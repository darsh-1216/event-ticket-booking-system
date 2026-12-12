import User from '../../src/models/User.js';
import { signAuthToken } from '../../src/services/auth.service.js';

export const createTestUser = async (overrides = {}) => {
  const uniqueSuffix = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const user = await User.create({
    name: overrides.name || 'Test User',
    email: overrides.email || `user_${uniqueSuffix}@example.com`,
    password: overrides.password || 'Password123!',
    role: overrides.role || 'user',
  });

  const token = signAuthToken(user);
  return { user, token };
};

export const createTestAdmin = async (overrides = {}) =>
  createTestUser({
    name: 'Test Admin',
    ...overrides,
    role: 'admin',
  });

