import httpStatus from "http-status";
import { nanoid } from "nanoid";

import { ApiError } from "../../utils/apiError";
import { eventValidation } from "../../validations";
import { eventContactMessageModel } from "../../models/eventContactMessage.model";

async function deleteEventContactMessageById(id: string) {
  const message = await eventContactMessageModel.findById(id);
  if (!message) {
    throw new ApiError(httpStatus.NOT_FOUND, "No contact message found");
  }
  message.isDeleted = true;
  message.deletedAt = new Date();
  await message.save();
  return message;
}


async function createContactMessage(
  payload: eventValidation.CreateContactMessageRequest["body"]
) {
  const resolvedPayload: Record<string, unknown> = { ...payload };
  resolvedPayload.firstName = payload.firstName.trim();
  resolvedPayload.lastName = payload.lastName.trim();
  resolvedPayload.email = payload.email.trim().toLowerCase();
  resolvedPayload.message = payload.message.trim();
  resolvedPayload.helpType = payload.helpType?.trim() || null;
  resolvedPayload.referenceNumber = `ECM-${nanoid(10)}`;

  const contactMessage = await eventContactMessageModel.create(resolvedPayload);

  return contactMessage;
}

async function getContactMessages(
  filter: Record<string, unknown> = {},
  options: Record<string, unknown> = {}
) {
  filter.isDeleted = { $ne: true };
  return await eventContactMessageModel.paginate(filter, options);
}


export {
  createContactMessage,
  getContactMessages,
  deleteEventContactMessageById,
};
