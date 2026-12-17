import express from "express";
import httpStatus from "http-status";

import { ApiError } from "../../utils/apiError";
import { eventValidation } from "../../validations";
import { catchAsync } from "../../utils/catchAsync";
import { isClientScoped } from "../../utils/clientScope";
import { filterObject } from "../../utils/filterObject";
import { dispatchDomainEmail } from "../../queues/queues";
import { eventService } from "../../services";

const createContactMessage = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const contactMessage = await eventService.createContactMessage(req.body);

    dispatchDomainEmail("event-contact-confirmation", contactMessage);
    dispatchDomainEmail("event-contact-admin-notification", contactMessage);

    res.status(httpStatus.CREATED).send(contactMessage);
  }
);

const getContactMessages = catchAsync(
  async (req: express.Request, res: express.Response) => {
    // Contact messages have no userId, so they can never be client-scoped.
    if (isClientScoped(req)) {
      throw new ApiError(httpStatus.FORBIDDEN, "Access denied");
    }

    const filters = filterObject(req.query, ["keywords"]);
    const options = filterObject(req.query, ["sortBy", "limit", "page"]);

    const andQueries: Record<string, unknown>[] = [];

    if (filters.keywords) {
      andQueries.push({
        $or: [
          { firstName: { $regex: filters.keywords, $options: "i" } },
          { lastName: { $regex: filters.keywords, $options: "i" } },
          { email: { $regex: filters.keywords, $options: "i" } },
          { phone: { $regex: filters.keywords, $options: "i" } },
          { referenceNumber: { $regex: filters.keywords, $options: "i" } },
        ],
      });
    }

    const filterQueries =
      andQueries.length > 0
        ? andQueries.length > 1
          ? { $and: andQueries }
          : andQueries[0]
        : {};

    const result = await eventService.getContactMessages(
      filterQueries,
      options
    );
    res.status(httpStatus.OK).send(result);
  }
);


const deleteContactMessage = catchAsync(
  async (req: express.Request, res: express.Response) => {
    await eventService.deleteEventContactMessageById(
      req.params.contactMessageId as string
    );
    res.status(httpStatus.NO_CONTENT).send();
  }
);

export {
  createContactMessage,
  getContactMessages,
  deleteContactMessage,
};
