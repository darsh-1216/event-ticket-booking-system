import { Router } from 'express';
import { bookEventTickets } from '../controllers/booking.controller.js';
import {
  addSeats,
  createEvent,
  deleteEvent,
  listEvents,
  searchEvents,
  updateEvent,
} from '../controllers/event.controller.js';
import authenticate from '../middleware/auth.middleware.js';
import authorizeRoles from '../middleware/role.middleware.js';
import validate from '../middleware/validate.middleware.js';
import { bookTicketsSchema } from '../validators/booking.validator.js';
import { idParamSchema } from '../validators/common.validator.js';
import {
  addSeatsSchema,
  createEventSchema,
  listEventsSchema,
  searchEventsSchema,
  updateEventSchema,
} from '../validators/event.validator.js';

const router = Router();

router.use(authenticate);

// Keep static /search before /:id routes so "search" is never treated as an ObjectId.
router.get('/search', validate(searchEventsSchema), searchEvents);
router.get('/', validate(listEventsSchema), listEvents);
router.post('/', authorizeRoles('admin'), validate(createEventSchema), createEvent);
router.post('/:id/book', validate(bookTicketsSchema), bookEventTickets);
router.post('/:id/add-seats', authorizeRoles('admin'), validate(addSeatsSchema), addSeats);
router.put('/:id', authorizeRoles('admin'), validate(updateEventSchema), updateEvent);
router.delete('/:id', authorizeRoles('admin'), validate(idParamSchema), deleteEvent);

export default router;

