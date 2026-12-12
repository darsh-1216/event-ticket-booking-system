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

export const findPaginatedUpcomingEvents = async (filter, { page = 1, limit = 12 } = {}) => {
  const queryFilter = {
    ...filter,
    date: {
      ...(filter.date || {}),
      $gt: filter.date?.$gt ?? now(),
    },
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

