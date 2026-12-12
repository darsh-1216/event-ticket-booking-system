import asyncHandler from '../utils/asyncHandler.js';
import * as eventService from '../services/event.service.js';

export const createEvent = asyncHandler(async (req, res) => {
  const event = await eventService.createEvent(req.body);

  res.status(201).json({
    success: true,
    data: event,
  });
});

export const listEvents = asyncHandler(async (req, res) => {
  const { events, pagination } = await eventService.listUpcomingEvents(req.validatedQuery);

  res.status(200).json({
    success: true,
    data: events,
    pagination,
  });
});

export const searchEvents = asyncHandler(async (req, res) => {
  const { events, pagination } = await eventService.searchUpcomingEvents(req.validatedQuery);

  res.status(200).json({
    success: true,
    data: events,
    pagination,
  });
});

export const updateEvent = asyncHandler(async (req, res) => {
  const event = await eventService.updateEvent(req.params.id, req.body);

  res.status(200).json({
    success: true,
    data: event,
  });
});

