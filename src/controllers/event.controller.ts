import express from "express";
import httpStatus from "http-status";

import { eventService } from "../services";
import { catchAsync } from "../utils/catchAsync";
import { filterObject } from "../utils/filterObject";
import { ApiError } from "../utils/apiError";

const createEvent = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const eventBookingInfo = await eventService.createEvent(req.body);
    res.status(httpStatus.OK).send(eventBookingInfo);
  }
);

const getEvents = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const options = filterObject(req.query, ["sortBy", "limit", "page"]);

    const result = await eventService.queryEvents({}, options);
    res.status(httpStatus.OK).send(result);
  }
);

const getEventById = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const eventDoc = await eventService.getEventById(req.params.eventId);

    if (!eventDoc) {
      throw new ApiError(httpStatus.NOT_FOUND, "No event found");
    }

    res.status(httpStatus.OK).send(eventDoc);
  }
);

const updateEventById = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const eventDoc = await eventService.updateEventById(
      req.params.eventId,
      req.body
    );
    res.status(httpStatus.OK).send(eventDoc);
  }
);

const changeEventStatusById = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const eventDoc = await eventService.changeEventStatusById(
      req.params.eventId,
      req.body
    );

    if (!eventDoc) {
      throw new ApiError(httpStatus.NOT_FOUND, "No event found");
    }

    res.status(httpStatus.OK).send(eventDoc);
  }
);

const getPublishedEvents = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const options = filterObject(req.query, ["sortBy", "limit", "page"]);

    const result = await eventService.queryEvents(
      {
        isPublished: true,
      },
      options
    );
    res.status(httpStatus.OK).send(result);
  }
);

const getPublishedEventBySlug = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const eventDoc = await eventService.getEventBySlug(req.params.eventSlug);

    if (!eventDoc) {
      throw new ApiError(
        httpStatus.NOT_FOUND,
        "No event found with the provided slug"
      );
    }

    if (!eventDoc.isPublished) {
      throw new ApiError(httpStatus.FORBIDDEN, "Event is not published");
    }

    res.status(httpStatus.OK).send(eventDoc);
  }
);

export {
  createEvent,
  getEvents,
  getEventById,
  updateEventById,
  changeEventStatusById,
  getPublishedEvents,
  getPublishedEventBySlug,
};
