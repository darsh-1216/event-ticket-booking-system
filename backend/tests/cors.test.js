import { describe, expect, it } from '@jest/globals';
import request from 'supertest';
import app from '../src/app.js';
import { createCorsOptions, getAllowedOrigins } from '../src/config/cors.js';

describe('CORS Configuration & Preflight', () => {
  const vercelOrigin = 'https://event-ticket-booking-system-jet.vercel.app';
  const localOrigin = 'http://localhost:5173';
  const untrustedOrigin = 'https://evil-client.example.com';

  it('allows the production Vercel origin on OPTIONS preflight for /api/auth/register', async () => {
    const response = await request(app)
      .options('/api/auth/register')
      .set('Origin', vercelOrigin)
      .set('Access-Control-Request-Method', 'POST')
      .set('Access-Control-Request-Headers', 'Content-Type, Authorization');

    expect([200, 204]).toContain(response.status);
    expect(response.headers['access-control-allow-origin']).toBe(vercelOrigin);
    expect(response.headers['access-control-allow-credentials']).toBe('true');
    expect(response.headers['access-control-allow-methods']).toMatch(/POST/);
    expect(response.headers['access-control-allow-headers']).toMatch(/Content-Type/i);
    expect(response.headers['access-control-allow-headers']).toMatch(/Authorization/i);
  });

  it('continues allowing http://localhost:5173 for local development', async () => {
    const response = await request(app)
      .options('/api/auth/register')
      .set('Origin', localOrigin)
      .set('Access-Control-Request-Method', 'POST')
      .set('Access-Control-Request-Headers', 'Content-Type');

    expect([200, 204]).toContain(response.status);
    expect(response.headers['access-control-allow-origin']).toBe(localOrigin);
    expect(response.headers['access-control-allow-credentials']).toBe('true');
  });

  it('returns production Vercel origin on actual API requests without using wildcard', async () => {
    const response = await request(app).get('/api/health').set('Origin', vercelOrigin);

    expect(response.status).toBe(200);
    expect(response.headers['access-control-allow-origin']).toBe(vercelOrigin);
    expect(response.headers['access-control-allow-origin']).not.toBe('*');
    expect(response.headers['access-control-allow-credentials']).toBe('true');
  });

  it('does not return Access-Control-Allow-Origin for untrusted origins', async () => {
    const response = await request(app)
      .options('/api/auth/register')
      .set('Origin', untrustedOrigin)
      .set('Access-Control-Request-Method', 'POST');

    expect(response.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('supports comma-separated CLIENT_URL env origins, strips trailing slashes, and rejects wildcard', () => {
    const origins = getAllowedOrigins(
      'https://preview.vercel.app/, https://custom.example.com , *'
    );

    expect(origins).toContain(localOrigin);
    expect(origins).toContain(vercelOrigin);
    expect(origins).toContain('https://preview.vercel.app');
    expect(origins).toContain('https://custom.example.com');
    expect(origins).not.toContain('*');

    const options = createCorsOptions('https://preview.vercel.app');
    expect(options.credentials).toBe(true);
  });
});

