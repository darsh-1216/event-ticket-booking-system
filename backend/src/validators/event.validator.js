import { z } from 'zod';
import { EVENT_CATEGORIES } from '../models/Event.js';
import { now } from '../utils/clock.js';
import { objectIdSchema } from './common.validator.js';

const eventBodyFields = {
  eventCode: z
    .string({ error: 'Event code is required' })
    .trim()
    .toUpperCase()
    .min(2, 'Event code must be at least 2 characters')
    .max(50, 'Event code must be at most 50 characters'),
  name: z
    .string({ error: 'Event name is required' })
    .trim()
    .min(2, 'Event name must be at least 2 characters')
    .max(150, 'Event name must be at most 150 characters'),
  venue: z
    .string({ error: 'Venue is required' })
    .trim()
    .min(2, 'Venue must be at least 2 characters')
    .max(200, 'Venue must be at most 200 characters'),
  category: z.enum(EVENT_CATEGORIES, {
    error: `Category must be one of: ${EVENT_CATEGORIES.join(', ')}`,
  }),
  date: z
    .string({ error: 'Event date and time is required' })
    .refine((value) => !Number.isNaN(Date.parse(value)), {
      message: 'Event date must be a valid ISO date/time',
    })
    .refine((value) => new Date(value) > now(), {
      message: 'Event date must be in the future',
    })
    .transform((value) => new Date(value)),
  ticketPrice: z
    .number({ error: 'Ticket price must be a valid number' })
    .min(0, 'Ticket price cannot be negative'),
  seatsAvailable: z
    .number({ error: 'Seats available must be a whole number' })
    .int('Seats available must be a whole number')
    .min(0, 'Seats available cannot be negative'),
};

export const createEventSchema = z.object({
  body: z.object(eventBodyFields),
});

export const updateEventSchema = z.object({
  params: z.object({
    id: objectIdSchema,
  }),
  body: z
    .object(eventBodyFields)
    .partial()
    .refine((body) => Object.keys(body).length > 0, {
      message: 'At least one field must be provided for update',
    }),
});

export const addSeatsSchema = z.object({
  params: z.object({
    id: objectIdSchema,
  }),
  body: z.object({
    seats: z
      .number({ error: 'Seats must be a whole number' })
      .int('Seats must be a whole number')
      .min(1, 'Seats to add must be at least 1'),
  }),
});

export const paginationQueryFields = {
  page: z.coerce
    .number({ error: 'Page must be a positive integer' })
    .int('Page must be a positive integer')
    .min(1, 'Page must be at least 1')
    .default(1),
  limit: z.coerce
    .number({ error: 'Limit must be a positive integer' })
    .int('Limit must be a positive integer')
    .min(1, 'Limit must be at least 1')
    .max(100, 'Limit cannot exceed 100')
    .default(12),
};

export const listEventsSchema = z.object({
  query: z.object(paginationQueryFields),
});

const parseOptionalDate = (value, { endOfDay = false } = {}) => {
  if (!value) return undefined;
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return new Date(`${value}T${endOfDay ? '23:59:59.999' : '00:00:00.000'}Z`);
  }
  return new Date(value);
};

const optionalDateString = z
  .string()
  .trim()
  .refine((value) => !value || !Number.isNaN(Date.parse(value)), {
    message: 'Invalid date format',
  })
  .optional();

const optionalPrice = z.coerce
  .number({ error: 'Price filter must be a valid number' })
  .min(0, 'Price filter cannot be negative')
  .optional();

export const searchEventsSchema = z.object({
  query: z
    .object({
      ...paginationQueryFields,
      name: z.string().trim().optional(),
      venue: z.string().trim().optional(),
      category: z.enum(EVENT_CATEGORIES, {
        error: `Category must be one of: ${EVENT_CATEGORIES.join(', ')}`,
      }).optional(),
      startDate: optionalDateString,
      endDate: optionalDateString,
      minPrice: optionalPrice,
      maxPrice: optionalPrice,
    })
    .superRefine((query, ctx) => {
      if (
        query.minPrice !== undefined &&
        query.maxPrice !== undefined &&
        query.minPrice > query.maxPrice
      ) {
        ctx.addIssue({
          code: 'custom',
          path: ['minPrice'],
          message: 'minPrice cannot be greater than maxPrice',
        });
      }

      const start = parseOptionalDate(query.startDate);
      const end = parseOptionalDate(query.endDate, { endOfDay: true });
      if (start && end && start > end) {
        ctx.addIssue({
          code: 'custom',
          path: ['startDate'],
          message: 'startDate cannot be after endDate',
        });
      }
    })
    .transform((query) => ({
      ...query,
      startDate: parseOptionalDate(query.startDate),
      endDate: parseOptionalDate(query.endDate, { endOfDay: true }),
    })),
});

