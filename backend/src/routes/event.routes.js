import { Router } from 'express';
import { createEvent, listEvents } from '../controllers/event.controller.js';
import authenticate from '../middleware/auth.middleware.js';
import authorizeRoles from '../middleware/role.middleware.js';
import validate from '../middleware/validate.middleware.js';
import { createEventSchema, listEventsSchema } from '../validators/event.validator.js';

const router = Router();

router.use(authenticate);

router.get('/', validate(listEventsSchema), listEvents);
router.post('/', authorizeRoles('admin'), validate(createEventSchema), createEvent);

export default router;

