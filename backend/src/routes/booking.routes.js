import { Router } from 'express';
import { getMyBookings } from '../controllers/booking.controller.js';
import authenticate from '../middleware/auth.middleware.js';

const router = Router();

router.use(authenticate);

router.get('/me', getMyBookings);

export default router;

