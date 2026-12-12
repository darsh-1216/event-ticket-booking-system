import { afterEach, describe, expect, it, jest } from '@jest/globals';
import express from 'express';
import request from 'supertest';
import AppError from '../src/utils/AppError.js';
import asyncHandler from '../src/utils/asyncHandler.js';
import { now, resetClock, setClock } from '../src/utils/clock.js';
import errorHandler from '../src/middleware/error.middleware.js';
import notFoundHandler from '../src/middleware/notFound.middleware.js';
import app from '../src/app.js';

describe('Core Infrastructure (AppError, asyncHandler, clock, error middleware)', () => {
  afterEach(() => {
    resetClock();
  });

  describe('AppError', () => {
    it('creates an operational error with statusCode and optional details', () => {
      const details = [{ field: 'email', message: 'Invalid email' }];
      const error = new AppError('Validation failed', 400, details);

      expect(error).toBeInstanceOf(Error);
      expect(error).toBeInstanceOf(AppError);
      expect(error.message).toBe('Validation failed');
      expect(error.statusCode).toBe(400);
      expect(error.errors).toEqual(details);
      expect(error.isOperational).toBe(true);
    });
  });

  describe('asyncHandler', () => {
    it('forwards rejected promises to Express next()', async () => {
      const boom = new AppError('Boom', 422);
      const next = jest.fn();
      const wrapped = asyncHandler(async () => {
        throw boom;
      });

      await wrapped({}, {}, next);

      expect(next).toHaveBeenCalledWith(boom);
    });
  });

  describe('clock utility', () => {
    it('allows deterministic time mocking and resets back to real time', () => {
      const fixedDate = new Date('2030-05-01T12:00:00.000Z');
      setClock(fixedDate);

      expect(now().toISOString()).toBe('2030-05-01T12:00:00.000Z');

      resetClock();
      const realNow = now();
      expect(realNow).toBeInstanceOf(Date);
      expect(Math.abs(Date.now() - realNow.getTime())).toBeLessThan(1000);
    });
  });

  describe('notFoundHandler & errorHandler', () => {
    const buildTestApp = () => {
      const testApp = express();
      testApp.use(express.json());
      testApp.get('/app-error', () => {
        throw new AppError('Invalid input', 422, [{ field: 'name', message: 'Required' }]);
      });
      testApp.get('/duplicate-key', (_req, _res, next) => {
        const err = new Error('E11000 duplicate key error');
        err.code = 11000;
        err.keyValue = { eventCode: 'EVT-100' };
        next(err);
      });
      testApp.get('/cast-error', (_req, _res, next) => {
        const err = new Error('Cast to ObjectId failed');
        err.name = 'CastError';
        err.path = '_id';
        err.value = 'not-an-id';
        next(err);
      });
      testApp.get('/unexpected', () => {
        throw new Error('Sensitive internal failure');
      });
      testApp.get('/mongoose-validation', (_req, _res, next) => {
        const err = new Error('Validation failed');
        err.name = 'ValidationError';
        err.errors = { ticketPrice: { path: 'ticketPrice', message: 'Must be >= 0' } };
        next(err);
      });
      testApp.post('/json-echo', (req, res) => {
        res.status(200).json(req.body);
      });
      testApp.use(notFoundHandler);
      testApp.use(errorHandler);
      return testApp;
    };

    it('returns standardized 404 JSON for unknown routes on main app', async () => {
      const response = await request(app).get('/api/does-not-exist');

      expect(response.status).toBe(404);
      expect(response.body).toEqual({
        success: false,
        message: 'Route not found: GET /api/does-not-exist',
      });
    });

    it('formats AppError with errors array', async () => {
      const response = await request(buildTestApp()).get('/app-error');

      expect(response.status).toBe(422);
      expect(response.body).toEqual({
        success: false,
        message: 'Invalid input',
        errors: [{ field: 'name', message: 'Required' }],
      });
    });

    it('maps Mongo duplicate key error (11000) to 409 Conflict', async () => {
      const response = await request(buildTestApp()).get('/duplicate-key');

      expect(response.status).toBe(409);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toMatch(/already exists/i);
    });

    it('maps Mongoose CastError to 400 Bad Request', async () => {
      const response = await request(buildTestApp()).get('/cast-error');

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toMatch(/invalid/i);
    });

    it('hides internal details on unexpected 500 errors', async () => {
      const response = await request(buildTestApp()).get('/unexpected');

      expect(response.status).toBe(500);
      expect(response.body).toEqual({
        success: false,
        message: 'Internal Server Error',
      });
    });

    it('maps Mongoose ValidationError and malformed JSON syntax errors to 400', async () => {
      const testApp = buildTestApp();
      const validationRes = await request(testApp).get('/mongoose-validation');
      expect(validationRes.status).toBe(400);
      expect(validationRes.body.errors).toEqual([
        { field: 'ticketPrice', message: 'Must be >= 0' },
      ]);

      const badJsonRes = await request(testApp)
        .post('/json-echo')
        .set('Content-Type', 'application/json')
        .send('{"broken":');
      expect(badJsonRes.status).toBe(400);
      expect(badJsonRes.body.message).toBe('Invalid JSON payload');
    });
  });
});

