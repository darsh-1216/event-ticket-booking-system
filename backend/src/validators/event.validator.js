import { z } from 'zod';
import { EVENT_CATEGORIES } from '../models/Event.js';
import { now } from '../utils/clock.js';

export const createEventSchema = z.object({
  body: z.object({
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
  }),
});

