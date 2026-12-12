import { beforeEach, describe, expect, it, vi } from 'vitest';
import apiClient, {
  AUTH_STORAGE_KEY,
  clearAuthStorage,
  resolveApiBaseUrl,
  setUnauthorizedHandler,
} from './client.js';

describe('apiClient', () => {
  beforeEach(() => {
    localStorage.clear();
    setUnauthorizedHandler(null);
  });

  it('attaches Bearer token from localStorage on outgoing requests', () => {
    localStorage.setItem(
      AUTH_STORAGE_KEY,
      JSON.stringify({ token: 'jwt-123', user: { id: '1', role: 'user' } })
    );

    const requestHandler = apiClient.interceptors.request.handlers[0].fulfilled;
    const config = requestHandler({ headers: {} });

    expect(config.headers.Authorization).toBe('Bearer jwt-123');
  });

  it('omits Authorization header when no token is stored', () => {
    const requestHandler = apiClient.interceptors.request.handlers[0].fulfilled;
    const config = requestHandler({ headers: {} });

    expect(config.headers.Authorization).toBeUndefined();
  });

  it('clears storage and triggers unauthorized callback on 401 for protected endpoints', async () => {
    localStorage.setItem(
      AUTH_STORAGE_KEY,
      JSON.stringify({ token: 'expired-jwt', user: { id: '1', role: 'user' } })
    );
    const onUnauthorized = vi.fn();
    setUnauthorizedHandler(onUnauthorized);

    const responseErrorHandler = apiClient.interceptors.response.handlers[0].rejected;

    await expect(
      responseErrorHandler({
        response: { status: 401, data: { message: 'Expired' } },
        config: { url: '/events' },
      })
    ).rejects.toBeDefined();

    expect(localStorage.getItem(AUTH_STORAGE_KEY)).toBeNull();
    expect(onUnauthorized).toHaveBeenCalledTimes(1);
  });

  it('does not trigger global unauthorized logout on /auth/login 401 errors', async () => {
    const onUnauthorized = vi.fn();
    setUnauthorizedHandler(onUnauthorized);

    const responseErrorHandler = apiClient.interceptors.response.handlers[0].rejected;

    await expect(
      responseErrorHandler({
        response: { status: 401, data: { message: 'Invalid email or password' } },
        config: { url: '/auth/login' },
      })
    ).rejects.toBeDefined();

    expect(onUnauthorized).not.toHaveBeenCalled();
  });

  it('clearAuthStorage removes persisted credentials', () => {
    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify({ token: 'abc' }));
    clearAuthStorage();
    expect(localStorage.getItem(AUTH_STORAGE_KEY)).toBeNull();
  });

  it('normalizes VITE_API_URL to always include the /api prefix once', () => {
    expect(resolveApiBaseUrl('https://event-ticket-booking-system-fdok.onrender.com')).toBe(
      'https://event-ticket-booking-system-fdok.onrender.com/api'
    );
    expect(resolveApiBaseUrl('https://event-ticket-booking-system-fdok.onrender.com/')).toBe(
      'https://event-ticket-booking-system-fdok.onrender.com/api'
    );
    expect(resolveApiBaseUrl('https://event-ticket-booking-system-fdok.onrender.com/api')).toBe(
      'https://event-ticket-booking-system-fdok.onrender.com/api'
    );
    expect(resolveApiBaseUrl('https://event-ticket-booking-system-fdok.onrender.com/api/')).toBe(
      'https://event-ticket-booking-system-fdok.onrender.com/api'
    );
    expect(resolveApiBaseUrl('')).toBe('http://localhost:5000/api');
    expect(resolveApiBaseUrl(undefined)).toBe('http://localhost:5000/api');
  });
});

