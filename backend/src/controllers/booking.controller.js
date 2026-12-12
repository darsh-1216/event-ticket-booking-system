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

export const getMyBookings = asyncHandler(async (req, res) => {
  const bookings = await bookingService.getUserBookings(req.user._id);

  res.status(200).json({
    success: true,
    data: bookings,
  });
});

export const cancelMyBooking = asyncHandler(async (req, res) => {
  const booking = await bookingService.cancelBooking({
    bookingId: req.params.id,
    userId: req.user._id,
  });

  res.status(200).json({
    success: true,
    data: booking,
  });
});

