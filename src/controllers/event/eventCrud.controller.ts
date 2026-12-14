import mongoose from "mongoose";
import express from "express";
import { isBefore } from "date-fns";
import httpStatus from "http-status";

import { HydratedUser } from "../../models";
import { ApiError } from "../../utils/apiError";
import { eventValidation } from "../../validations";
import { catchAsync } from "../../utils/catchAsync";
import { filterObject } from "../../utils/filterObject";
import {
  canAccessClientRecord,
  clientScopeFilter,
  isClientScoped,
} from "../../utils/clientScope";
import { EventStatusEnum, UserRoleEnum } from "../../lib/enums";
import { eventService } from "../../services";

const createEvent = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const user = req.user as HydratedUser | undefined;
    if (user?.role === UserRoleEnum.ORGANISER) {
      req.body.createdBy = user.id;
    }
    const eventBookingInfo = await eventService.createEvent(req.body);
    res.status(httpStatus.CREATED).send(eventBookingInfo);
  }
);

const getEvents = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const filters = filterObject(req.query, [
      "keywords",
      "categories",
      "isFeatured",
      "isFree",
      "isExternalEvent",
      "status",
      "fiscalYear",
    ]);
    const options = filterObject(req.query, ["sortBy", "limit", "page"]);

    const andQueries: Record<string, unknown>[] = [];

    if (filters.keywords) {
      andQueries.push({
        $or: [
          { title: { $regex: filters.keywords, $options: "i" } },
          { description: { $regex: filters.keywords, $options: "i" } },
          { tags: { $regex: filters.keywords, $options: "i" } },
        ],
      });
    }

    if (filters.categories) {
      const categories = Array.isArray(filters.categories)
        ? filters.categories
        : filters.categories.split(",");

      andQueries.push({ categories: { $in: categories } });
    }

    if (filters.status) {
      const status = Array.isArray(filters.status)
        ? filters.status
        : filters.status.split(",");

      andQueries.push({ status: { $in: status } });
    }

    if (typeof filters.isFeatured === "boolean") {
      andQueries.push({ isFeatured: filters.isFeatured });
    }

    if (filters.isFree !== undefined) {
      const isFreeValues = Array.isArray(filters.isFree)
        ? filters.isFree
        : [filters.isFree];

      if (isFreeValues.length) {
        andQueries.push({ isFree: { $in: isFreeValues } });
      }
    }

    if (filters.isExternalEvent !== undefined) {
      const isExternalValues = Array.isArray(filters.isExternalEvent)
        ? filters.isExternalEvent
        : [filters.isExternalEvent];

      if (isExternalValues.length) {
        andQueries.push({ isExternalEvent: { $in: isExternalValues } });
      }
    }

    if (filters.fiscalYear) {
      const fiscalYearsList = Array.isArray(filters.fiscalYear)
        ? filters.fiscalYear
        : [filters.fiscalYear];

      const dateRanges = fiscalYearsList
        .map((fy: string) => {
          const [startYearStr, endYearStr] = fy.split("/");
          const startYear = parseInt(startYearStr, 10);
          const endYear = parseInt(endYearStr, 10);
          if (!isNaN(startYear) && !isNaN(endYear)) {
            return {
              $gte: new Date(`${startYear}-07-01T00:00:00.000Z`),
              $lte: new Date(`${endYear}-06-30T23:59:59.999Z`),
            };
          }
          return null;
        })
        .filter(Boolean);

      if (dateRanges.length === 1) {
        andQueries.push({ createdAt: dateRanges[0] });
      } else if (dateRanges.length > 1) {
        andQueries.push({
          $or: dateRanges.map((d) => ({ createdAt: d })),
        });
      }
    }

    const user = req.user as HydratedUser | undefined;
    if (
      user &&
      ![
        UserRoleEnum.ADMIN,
        UserRoleEnum.SUPER_ADMIN,
        UserRoleEnum.EVENT_ADMIN,
      ].includes(user.role as UserRoleEnum)
    ) {
      andQueries.push({
        $or: [{ createdBy: user.id }, { "managementUsers.userId": user.id }],
      });
    }

    const filterQueries =
      andQueries.length > 1 ? { $and: andQueries } : andQueries[0];

    const result = await eventService.queryEvents(filterQueries, options);
    res.status(httpStatus.OK).send(result);
  }
);

const getEventTeams = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const user = req.user as HydratedUser;
    const teams = await eventService.getAccessibleEventTeams(
      user.id.toString(),
      (req as { eventAccessibleIds?: mongoose.Types.ObjectId[] })
        .eventAccessibleIds
    );
    res
      .status(httpStatus.OK)
      .send({ results: teams, totalResults: teams.length });
  }
);

const getEventById = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const eventDoc = await eventService.getEventById(
      req.params.eventId as string
    );

    if (!eventDoc) {
      throw new ApiError(httpStatus.NOT_FOUND, "No event found");
    }

    res.status(httpStatus.OK).send(eventDoc);
  }
);


const updateEventById = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const eventDoc = await eventService.updateEventById(
      req.params.eventId as string,
      req.body
    );
    res.status(httpStatus.OK).send(eventDoc);
  }
);

const changeEventStatusById = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const eventDoc = await eventService.changeEventStatusById(
      req.params.eventId as string,
      req.body
    );

    if (!eventDoc) {
      throw new ApiError(httpStatus.NOT_FOUND, "No event found");
    }

    res.status(httpStatus.OK).send(eventDoc);
  }
);

const featureEventById = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const eventDoc = await eventService.featureEventById(
      req.params.eventId as string,
      req.body
    );

    if (!eventDoc) {
      throw new ApiError(httpStatus.NOT_FOUND, "No event found");
    }

    res.status(httpStatus.OK).send(eventDoc);
  }
);

const submitEventForReview = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const user = req.user as HydratedUser | undefined;
    const eventDoc = await eventService.submitEventForReview(
      req.params.eventId as string,
      user?.id
    );
    res.status(httpStatus.OK).send(eventDoc);
  }
);

const approveEvent = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const eventDoc = await eventService.approveEvent(
      req.params.eventId as string
    );
    res.status(httpStatus.OK).send(eventDoc);
  }
);

const rejectEvent = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const eventDoc = await eventService.rejectEvent(
      req.params.eventId as string
    );
    res.status(httpStatus.OK).send(eventDoc);
  }
);

function isOccurrenceHappeningNow(
  occurrences: Array<{ start: Date | string; end: Date | string }>,
  now: Date
) {
  const nowMs = now.getTime();
  return occurrences.some(
    ({ start, end }) =>
      new Date(start).getTime() <= nowMs && new Date(end).getTime() >= nowMs
  );
}

const getPublicEvents = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const filters = filterObject(req.query, [
      "keywords",
      "location",
      "category",
      "date",
      "dateFrom",
      "dateTo",
      "states",
      "isFeatured",
      "status",
      "month",
      "priceSort",
    ]);
    const options = filterObject(req.query, ["sortBy", "limit", "page"]);
    const now = new Date();

    const andQueries: Record<string, unknown>[] = [{ status: EventStatusEnum.PUBLISHED }];

    if (filters.keywords) {
      andQueries.push({
        $or: [
          { title: { $regex: filters.keywords, $options: "i" } },
          { description: { $regex: filters.keywords, $options: "i" } },
          { tags: { $regex: filters.keywords, $options: "i" } },
        ],
      });
    }

    if (filters.category) {
      andQueries.push({ categories: filters.category });
    }

    if (filters.location) {
      andQueries.push({
        $or: [
          { "venue.name": { $regex: filters.location, $options: "i" } },
          { "venue.city": { $regex: filters.location, $options: "i" } },
          { "venue.country": { $regex: filters.location, $options: "i" } },
          { "venue.address": { $regex: filters.location, $options: "i" } },
        ],
      });
    }

    // states: comma-separated AU state abbreviations (e.g. "NSW,VIC")
    if (filters.states) {
      const stateList = (filters.states as string)
        .split(",")
        .map((s: string) => s.trim())
        .filter(Boolean);
      if (stateList.length > 0) {
        andQueries.push({
          $or: stateList.map((s: string) => ({
            "venue.state": { $regex: `^${s}$`, $options: "i" },
          })),
        });
      }
    }

    // dateFrom / dateTo: yyyy-MM-dd range on first occurrence start
    if (filters.dateFrom || filters.dateTo) {
      const rangeQuery: Record<string, Date> = {};
      if (filters.dateFrom) {
        rangeQuery.$gte = new Date(`${filters.dateFrom}T00:00:00.000Z`);
      }
      if (filters.dateTo) {
        rangeQuery.$lte = new Date(`${filters.dateTo}T23:59:59.999Z`);
      }
      andQueries.push({ "schedule.occurrences.0.start": rangeQuery });
    } else if (filters.date) {
      // legacy exact-date fallback
      andQueries.push({
        $expr: {
          $eq: [
            {
              $dateToString: {
                format: "%Y-%m-%d",
                date: "$schedule.start",
                timezone: "$schedule.timezone",
              },
            },
            filters.date,
          ],
        },
      });
    }

    if (filters.status === "upcoming") {
      andQueries.push({
        $or: [
          {
            "schedule.occurrences": {
              $elemMatch: { start: { $gte: now } },
            },
          },
          {
            "schedule.occurrences": {
              $elemMatch: {
                start: { $lte: now },
                end: { $gte: now },
              },
            },
          },
        ],
      });
      options.sortBy =
        options.sortBy ||
        "isEOM:desc,isFeatured:desc,schedule.occurrences.0.start:asc";
    }

    if (filters.status === "past") {
      andQueries.push({
        $expr: {
          $lt: [{ $max: "$schedule.occurrences.end" }, now],
        },
      });
    }

    if (filters.month) {
      andQueries.push({ isEOM: true });
    }

    if (typeof filters.isFeatured === "boolean") {
      andQueries.push({ isFeatured: filters.isFeatured });
    }

    const filterQueries =
      andQueries.length > 1 ? { $and: andQueries } : andQueries[0];

    let result;
    if (filters.month) {
      result = await eventService.queryEOMEvents(filterQueries, options);
    } else if (filters.priceSort) {
      result = await eventService.queryEventsSortedByPrice(
        filterQueries,
        options,
        filters.priceSort
      );
    } else {
      result = await eventService.queryEvents(filterQueries, options);
    }

    result.results = result.results.map((event: any) => {
      const eventData =
        typeof event.toJSON === "function" ? event.toJSON() : event;
      return {
        ...eventData,
        isHappeningNow: isOccurrenceHappeningNow(
          eventData.schedule?.occurrences ?? [],
          now
        ),
      };
    });

    res.status(httpStatus.OK).send(result);
  }
);

const getPublicEventBySlug = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const eventDoc = await eventService.getEventBySlug(
      req.params.eventSlug as string
    );

    if (!eventDoc) {
      throw new ApiError(
        httpStatus.NOT_FOUND,
        "No event found with the provided slug"
      );
    }

    if (eventDoc.status !== EventStatusEnum.PUBLISHED) {
      throw new ApiError(httpStatus.FORBIDDEN, "Event is not published");
    }

    res.status(httpStatus.OK).send(eventDoc);
  }
);


const deleteEvent = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const eventDoc = await eventService.getEventById(
      req.params.eventId as string
    );
    if (!eventDoc) {
      throw new ApiError(httpStatus.NOT_FOUND, "No event found");
    }
    await eventService.deleteEventById(req.params.eventId as string);
    res.status(httpStatus.NO_CONTENT).send();
  }
);


export {
  createEvent,
  getEvents,
  getEventTeams,
  getEventById,
  updateEventById,
  changeEventStatusById,
  featureEventById,
  submitEventForReview,
  approveEvent,
  rejectEvent,
  getPublicEvents,
  getPublicEventBySlug,
  deleteEvent,
};
