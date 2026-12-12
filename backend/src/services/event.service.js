import Booking from '../models/Booking.js';
import Event from '../models/Event.js';
import AppError from '../utils/AppError.js';
import { now } from '../utils/clock.js';

export const createEvent = async (eventData) => {
  const normalizedCode = eventData.eventCode.trim().toUpperCase();
  const existing = await Event.findOne({ eventCode: normalizedCode });

  if (existing) {
    throw new AppError(`Event with code "${normalizedCode}" already exists`, 409);
  }

  return Event.create({
    ...eventData,
    eventCode: normalizedCode,
  });
};

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const findPaginatedUpcomingEvents = async (filter, { page = 1, limit = 12 } = {}) => {
  const dateFilter = {
    ...(filter.date || {}),
    $gt: now(),
  };

  const queryFilter = {
    ...filter,
    date: dateFilter,
  };

  const skip = (page - 1) * limit;
  const [events, total] = await Promise.all([
    Event.find(queryFilter).sort({ date: 1 }).skip(skip).limit(limit),
    Event.countDocuments(queryFilter),
  ]);

  return {
    events,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
};

export const listUpcomingEvents = async (pagination) =>
  findPaginatedUpcomingEvents({}, pagination);

export const searchUpcomingEvents = async ({
  name,
  venue,
  category,
  startDate,
  endDate,
  minPrice,
  maxPrice,
  page,
  limit,
}) => {
  const filter = {};

  if (name) {
    filter.name = new RegExp(escapeRegex(name), 'i');
  }
  if (venue) {
    filter.venue = new RegExp(escapeRegex(venue), 'i');
  }
  if (category) {
    filter.category = category;
  }
  if (startDate || endDate) {
    filter.date = {
      ...(startDate ? { $gte: startDate } : {}),
      ...(endDate ? { $lte: endDate } : {}),
    };
  }
  if (minPrice !== undefined || maxPrice !== undefined) {
    filter.ticketPrice = {
      ...(minPrice !== undefined ? { $gte: minPrice } : {}),
      ...(maxPrice !== undefined ? { $lte: maxPrice } : {}),
    };
  }

  return findPaginatedUpcomingEvents(filter, { page, limit });
};

export const updateEvent = async (eventId, updates) => {
  const event = await Event.findById(eventId);
  if (!event) {
    throw new AppError('Event not found', 404);
  }

  if (updates.eventCode) {
    const normalizedCode = updates.eventCode.trim().toUpperCase();
    const duplicate = await Event.findOne({
      eventCode: normalizedCode,
      _id: { $ne: eventId },
    });
    if (duplicate) {
      throw new AppError(`Event with code "${normalizedCode}" already exists`, 409);
    }
    updates.eventCode = normalizedCode;
  }

  Object.assign(event, updates);
  await event.save();
  return event;
};

export const deleteEvent = async (eventId) => {
  const event = await Event.findById(eventId);
  if (!event) {
    throw new AppError('Event not found', 404);
  }

  // Block deleting events with active confirmed bookings so ticket holders are not silently orphaned.
  const hasConfirmedBookings = await Booking.exists({
    event: eventId,
    status: 'confirmed',
  });

  if (hasConfirmedBookings) {
    throw new AppError('Cannot delete an event that has confirmed bookings', 409);
  }

  await Event.deleteOne({ _id: eventId });
  return { deletedId: eventId };
};

export const addSeatsToEvent = async (eventId, seats) => {
  const updatedEvent = await Event.findByIdAndUpdate(
    eventId,
    { $inc: { seatsAvailable: seats } },
    { new: true, runValidators: true }
  );

  if (!updatedEvent) {
    throw new AppError('Event not found', 404);
  }

  return updatedEvent;
};

