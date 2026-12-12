import asyncHandler from '../utils/asyncHandler.js';
import * as bookingService from '../services/booking.service.js';

export const bookEventTickets = asyncHandler(async (req, res) => {
  const booking = await bookingService.bookTickets({
    userId: req.user._id,
    eventId: req.params.id,
    tickets: req.body.tickets,
  });

  res.status(201).json({
    success: true,
    data: booking,
  });
});

