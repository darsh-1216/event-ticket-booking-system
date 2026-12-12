import Booking from '../models/Booking.js';
import Event from '../models/Event.js';
import AppError from '../utils/AppError.js';
import { now } from '../utils/clock.js';

export const bookTickets = async ({ userId, eventId, tickets }) => {
  const currentTime = now();

  // Atomically check upcoming date & sufficient seats while decrementing to prevent overselling.
  const updatedEvent = await Event.findOneAndUpdate(
    {
      _id: eventId,
      date: { $gt: currentTime },
      seatsAvailable: { $gte: tickets },
    },
    { $inc: { seatsAvailable: -tickets } },
    { new: true }
  );

  if (!updatedEvent) {
    const existingEvent = await Event.findById(eventId);
    if (!existingEvent) {
      throw new AppError('Event not found', 404);
    }
    if (existingEvent.date <= currentTime) {
      throw new AppError('Cannot book tickets for a past or already started event', 400);
    }
    throw new AppError(
      existingEvent.seatsAvailable === 0
        ? 'This event is sold out'
        : `Only ${existingEvent.seatsAvailable} seat(s) available`,
      409
    );
  }

  // Snapshot price at booking time so future event price edits never alter historical bookings.
  const totalPrice = Number((updatedEvent.ticketPrice * tickets).toFixed(2));

  try {
    return await Booking.create({
      user: userId,
      event: updatedEvent._id,
      tickets,
      totalPrice,
      bookingDate: currentTime,
      status: 'confirmed',
    });
  } catch (error) {
    // Compensating rollback ensures seats are not lost if booking persistence fails.
    await Event.updateOne({ _id: eventId }, { $inc: { seatsAvailable: tickets } });
    throw error;
  }
};

export const getUserBookings = async (userId) =>
  Booking.find({ user: userId })
    .populate('event', 'eventCode name venue category date ticketPrice seatsAvailable')
    .sort({ bookingDate: -1, _id: -1 });

export const cancelBooking = async ({ bookingId, userId }) => {
  const existing = await Booking.findById(bookingId).populate('event');

  if (!existing) {
    throw new AppError('Booking not found', 404);
  }

  if (existing.user.toString() !== userId.toString()) {
    throw new AppError('Forbidden: you can only cancel your own bookings', 403);
  }

  if (!existing.event || existing.event.date <= now()) {
    throw new AppError('Cannot cancel a booking after the event has started', 400);
  }

  if (existing.status === 'cancelled') {
    throw new AppError('Booking is already cancelled', 409);
  }

  // Atomically transition confirmed -> cancelled so concurrent cancels cannot double-refund seats.
  const cancelled = await Booking.findOneAndUpdate(
    {
      _id: bookingId,
      user: userId,
      status: 'confirmed',
    },
    { $set: { status: 'cancelled' } },
    { new: true }
  );

  if (!cancelled) {
    throw new AppError('Booking is already cancelled', 409);
  }

  try {
    await Event.updateOne(
      { _id: existing.event._id },
      { $inc: { seatsAvailable: existing.tickets } }
    );
  } catch (error) {
    await Booking.updateOne({ _id: bookingId }, { $set: { status: 'confirmed' } });
    throw error;
  }

  return cancelled;
};

