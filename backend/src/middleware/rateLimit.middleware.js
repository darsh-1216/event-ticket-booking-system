import { rateLimit } from 'express-rate-limit';

export const createAuthRateLimiter = (options = {}) =>
  rateLimit({
    windowMs: options.windowMs ?? 15 * 60 * 1000,
    max: options.max ?? 50,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (_req, res) => {
      res.status(429).json({
        success: false,
        message: 'Too many authentication attempts, please try again later.',
      });
    },
    ...options,
  });

export const authRateLimiter = createAuthRateLimiter({
  skip: () => process.env.NODE_ENV === 'test',
});

