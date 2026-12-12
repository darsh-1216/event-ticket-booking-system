import Event from '../models/Event.js';
import AppError from '../utils/AppError.js';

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

