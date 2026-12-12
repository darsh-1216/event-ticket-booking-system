import { Router } from 'express';
import { cancelMyBooking, getMyBookings } from '../controllers/booking.controller.js';
import authenticate from '../middleware/auth.middleware.js';
import validate from '../middleware/validate.middleware.js';
import { idParamSchema } from '../validators/common.validator.js';

const router = Router();

router.use(authenticate);

router.get('/me', getMyBookings);
router.post('/:id/cancel', validate(idParamSchema), cancelMyBooking);

export default router;
