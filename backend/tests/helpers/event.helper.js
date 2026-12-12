import Event from '../../src/models/Event.js';
import { now } from '../../src/utils/clock.js';

let eventSequence = 0;

export const createTestEvent = async (overrides = {}) => {
  eventSequence += 1;
  const futureDate = new Date(now().getTime() + 7 * 24 * 60 * 60 * 1000);

  return Event.create({
    eventCode: overrides.eventCode || `EVT-${Date.now()}-${eventSequence}`,
    name: overrides.name || `Sample Event ${eventSequence}`,
    venue: overrides.venue || 'Main Hall',
    category: overrides.category || 'concert',
    date: overrides.date || futureDate,
    ticketPrice: overrides.ticketPrice ?? 50,
    seatsAvailable: overrides.seatsAvailable ?? 100,
  });
};

