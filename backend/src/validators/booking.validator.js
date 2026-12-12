import { z } from 'zod';
import { objectIdSchema } from './common.validator.js';

export const bookTicketsSchema = z.object({
  params: z.object({
    id: objectIdSchema,
  }),
  body: z.object({
    tickets: z
      .number({ error: 'Ticket count must be a whole number' })
      .int('Ticket count must be a whole number')
      .min(1, 'At least 1 ticket must be booked'),
  }),
});

