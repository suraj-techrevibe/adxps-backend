import mongoose from "mongoose";
import httpStatus from "http-status";

import { eventModel, userModel } from "../../models";
import { ApiError } from "../../utils/apiError";
import { dispatchDomainEmail } from "../../queues/queues";
import { config } from "../../constants/config";
import {
  eventPermissions,
  eventRolePermissions,
  eventRoles,
  isEventRoleKey,
} from "../../constants/eventRbac";
import { getEventById } from "./eventCrud.service";

async function assignUserToEvent(
  eventId: string,
  userId: string,
  role: string
) {
  if (!isEventRoleKey(role) || role === eventRoles.OWNER) {
    throw new ApiError(httpStatus.BAD_REQUEST, "Invalid event management role");
  }

  if (!(await userModel.exists({ _id: userId, isDeleted: { $ne: true } }))) {
    throw new ApiError(httpStatus.NOT_FOUND, "User not found");
  }

  const eventDoc = await getEventById(eventId);

  if (!eventDoc) throw new ApiError(httpStatus.NOT_FOUND, "Event not found");

  // Check if user is already assigned to this event
  const existingAssignment = eventDoc.managementUsers.find(
    (m) => m.userId.toString() === userId && m.role === role
  );

  if (existingAssignment)
    throw new ApiError(
      httpStatus.CONFLICT,
      "User already assigned to this role"
    );

  // Remove any existing assignment for this user in this event
  eventDoc.managementUsers = eventDoc.managementUsers.filter(
    (m) => m.userId.toString() !== userId
  );

  eventDoc.managementUsers.push({
    userId: new mongoose.Types.ObjectId(userId),
    role,
    assignedAt: new Date(),
  });

  return await eventDoc.save();
}

async function inviteUserToEvent(eventId: string, email: string, role: string) {
  const user = await userModel.findOne({
    email: email.trim().toLowerCase(),
    isDeleted: { $ne: true },
  });
  if (!user)
    throw new ApiError(
      httpStatus.NOT_FOUND,
      "No ADXPS account was found for this email"
    );
  return assignUserToEvent(eventId, user.id, role);
}

async function removeUserFromEvent(eventId: string, userId: string) {
  const eventDoc = await getEventById(eventId);
  if (!eventDoc) throw new ApiError(httpStatus.NOT_FOUND, "Event not found");

  const initialLength = eventDoc.managementUsers.length;
  eventDoc.managementUsers = eventDoc.managementUsers.filter(
    (m) => m.userId.toString() !== userId
  );

  if (eventDoc.managementUsers.length === initialLength) {
    throw new ApiError(
      httpStatus.NOT_FOUND,
      "User not found in event management"
    );
  }

  return await eventDoc.save();
}

async function getEventManagementUsers(eventId: string) {
  const eventDoc = await eventModel
    .findById(eventId)
    .populate("managementUsers.userId", "name email")
    .populate("createdBy", "name email");
  if (!eventDoc) throw new ApiError(httpStatus.NOT_FOUND, "Event not found");
  const members = [...eventDoc.managementUsers];
  if (
    eventDoc.createdBy &&
    !members.some(
      (member) => member.userId.toString() === eventDoc.createdBy?.toString()
    )
  ) {
    members.unshift({
      userId: eventDoc.createdBy as mongoose.Types.ObjectId,
      role: eventRoles.OWNER,
      assignedAt: eventDoc.createdAt
        ? new Date(eventDoc.createdAt)
        : new Date(),
    });
  }
  return members;
}

async function getEventAccess(eventId: string, userId: string) {
  const eventDoc = await eventModel
    .findById(eventId)
    .select("createdBy managementUsers");
  if (!eventDoc) throw new ApiError(httpStatus.NOT_FOUND, "Event not found");

  if (eventDoc.createdBy?.toString() === userId) {
    return {
      role: eventRoles.OWNER,
      permissions: Object.values(eventPermissions),
    };
  }

  const membership = eventDoc.managementUsers.find(
    (member) => member.userId.toString() === userId
  );
  if (!membership || !isEventRoleKey(membership.role)) {
    throw new ApiError(httpStatus.FORBIDDEN, "Event access denied");
  }

  return {
    role: membership.role,
    permissions: eventRolePermissions[membership.role],
  };
}

// Event Gallery Image CRUD

/**
 * Inserts an image into the gallery at the requested rank position.
 * If rank is omitted the image is appended at the end.
 * Any existing images whose rank is >= the target rank are shifted up by 1,
 * so the final order always stays contiguous and 1-based.
 */

export {
  assignUserToEvent,
  inviteUserToEvent,
  removeUserFromEvent,
  getEventManagementUsers,
  getEventAccess,
};
