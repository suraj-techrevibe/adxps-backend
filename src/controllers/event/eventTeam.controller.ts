import express from "express";
import httpStatus from "http-status";

import { HydratedUser } from "../../models";
import { ApiError } from "../../utils/apiError";
import { eventValidation } from "../../validations";
import { catchAsync } from "../../utils/catchAsync";
import { eventService } from "../../services";

const getEventManagementUsers = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const eventDoc = await eventService.getEventManagementUsers(
      req.params.eventId as string
    );
    res.status(httpStatus.OK).send(eventDoc);
  }
);

const getEventAccess = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const user = req.user as HydratedUser;
    const access = await eventService.getEventAccess(
      req.params.eventId as string,
      user.id
    );
    res.status(httpStatus.OK).send(access);
  }
);

const assignUserToEvent = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const { userId, role } = req.body;
    const eventDoc = await eventService.assignUserToEvent(
      req.params.eventId as string,
      userId,
      role
    );
    res
      .status(httpStatus.OK)
      .send(
        eventDoc.managementUsers.find((m) => m.userId.toString() === userId)
      );
  }
);

const inviteUserToEvent = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const { email, role } = req.body;
    const eventDoc = await eventService.inviteUserToEvent(
      req.params.eventId as string,
      email,
      role
    );
    res
      .status(httpStatus.OK)
      .send(eventDoc.managementUsers[eventDoc.managementUsers.length - 1]);
  }
);

const removeUserFromEvent = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const eventDoc = await eventService.removeUserFromEvent(
      req.params.eventId as string,
      req.params.userId as string
    );
    res.status(httpStatus.OK).send();
  }
);

// Event Gallery Image CRUD


export {
  getEventManagementUsers,
  getEventAccess,
  assignUserToEvent,
  inviteUserToEvent,
  removeUserFromEvent,
};
