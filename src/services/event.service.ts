import httpStatus from "http-status";

import { eventModel } from "../models";
import { ApiError } from "../utils/apiError";
import { eventValidation } from "../validations";

async function createEvent(
  payload: eventValidation.CreateEventRequest["body"]
) {
  if (payload.isFree) {
    payload.currency = null;
    payload.tickets = [];
    payload.refundPolicy = null;
    payload.isTransferable = null;
  }

  return await eventModel.create(payload);
}

async function queryEvents(
  filter: Record<string, any> = {},
  options: Record<string, any> = {}
) {
  return await eventModel.paginate(filter, options);
}

async function getEventBySlug(slug: string) {
  return await eventModel.findOne({ slug });
}

async function getEventById(id: string) {
  return await eventModel.findById(id);
}

async function updateEventById(
  id: string,
  payload: eventValidation.UpdateEventByIdRequest["body"]
) {
  const eventDoc = await getEventById(id);

  if (!eventDoc) {
    throw new ApiError(httpStatus.NOT_FOUND, "Event not found");
  }

  if (payload.isFree) {
    payload.currency = null;
    payload.tickets = [];
    payload.refundPolicy = null;
    payload.isTransferable = null;
  }

  Object.assign(eventDoc, payload);
  await eventDoc.save();
  return eventDoc;
}

async function changeEventStatusById(
  id: string,
  payload: eventValidation.ChangeEventStatusByIdRequest["body"]
) {
  return await eventModel.findByIdAndUpdate(id, payload, {
    new: true,
  });
}

export {
  createEvent,
  queryEvents,
  getEventBySlug,
  getEventById,
  updateEventById,
  changeEventStatusById,
};
