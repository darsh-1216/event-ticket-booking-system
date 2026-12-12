import { Router } from 'express';
import { createEvent, listEvents, searchEvents } from '../controllers/event.controller.js';
import authenticate from '../middleware/auth.middleware.js';
import authorizeRoles from '../middleware/role.middleware.js';
import validate from '../middleware/validate.middleware.js';
import {
  createEventSchema,
  listEventsSchema,
  searchEventsSchema,
} from '../validators/event.validator.js';

const router = Router();

router.use(authenticate);

// Keep static /search before /:id routes so "search" is never treated as an ObjectId.
router.get('/search', validate(searchEventsSchema), searchEvents);
router.get('/', validate(listEventsSchema), listEvents);
router.post('/', authorizeRoles('admin'), validate(createEventSchema), createEvent);

export default router;

