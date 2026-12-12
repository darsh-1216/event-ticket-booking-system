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

export const deleteEvent = asyncHandler(async (req, res) => {
  const result = await eventService.deleteEvent(req.params.id);

  res.status(200).json({
    success: true,
    message: 'Event deleted successfully',
    data: result,
  });
});

export const addSeats = asyncHandler(async (req, res) => {
  const event = await eventService.addSeatsToEvent(req.params.id, req.body.seats);

  res.status(200).json({
    success: true,
    data: event,
  });
});

