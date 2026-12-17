import slugify from "slugify";
import mongoose from "mongoose";
import httpStatus from "http-status";

import { eventModel, userModel, HydratedEvent } from "../../models";
import { EventStatusEnum } from "../../lib/enums";
import { ApiError } from "../../utils/apiError";
import { eventValidation } from "../../validations";
import { eventRoles, isEventRoleKey } from "../../constants/eventRbac";

async function generateUniqueSlug(title: string): Promise<string> {
  const base = slugify(title, {
    lower: true,
    strict: true,
    trim: true,
  });

  const escapedBase = base.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

  const existing = await eventModel
    .find({ slug: { $regex: `^${escapedBase}(?:-\\d+)?$` } })
    .select("slug")
    .lean();

  if (existing.length === 0) return base;

  let maxCounter = 0;
  for (const doc of existing) {
    const match = doc.slug.match(new RegExp(`^${escapedBase}-(\\d+)$`));
    if (match) {
      const num = parseInt(match[1]!, 10);
      if (!isNaN(num) && num > maxCounter) maxCounter = num;
    }
  }

  return `${base}-${maxCounter + 1}`;
}

async function createEvent(
  payload: eventValidation.CreateEventRequest["body"]
) {
  const resolvedPayload: Record<string, unknown> = { ...payload };

  if (payload.isFree) {
    resolvedPayload.currency = null;
  }

  if (!payload.isExternalEvent) {
    resolvedPayload.redirectLink = null;
  }

  resolvedPayload.tickets = payload.tickets.map((ticket) => ({
    ...ticket,
    price: payload.isFree ? 0 : ticket.price,
    bookingFee: payload.isFree ? 0 : ticket.bookingFee,
    total: ticket.isLimited ? 0 : ticket.total,
  }));

  resolvedPayload.slug = await generateUniqueSlug(String(resolvedPayload.title));

  if (resolvedPayload.createdBy) {
    resolvedPayload.managementUsers = [
      {
        userId: new mongoose.Types.ObjectId(String(resolvedPayload.createdBy)),
        role: eventRoles.OWNER,
        assignedAt: new Date(),
      },
    ];
  }

  return await eventModel.create(resolvedPayload);
}

async function queryEvents(
  filter: Record<string, unknown> = {},
  options: Record<string, unknown> = {}
) {
  filter.isDeleted = { $ne: true };
  options.populate = options.populate ?? "managementUsers.userId";
  return await eventModel.paginate(filter, options);
}

async function getAccessibleEventTeams(
  userId: string,
  accessibleEventIds?: mongoose.Types.ObjectId[]
) {
  const userObjectId = new mongoose.Types.ObjectId(userId);
  const privilegedRoles = ["ADMIN", "SUPER_ADMIN", "EVENT_ADMIN"];
  const filter: Record<string, unknown> = { isDeleted: { $ne: true } };
  if (accessibleEventIds?.length) {
    filter._id = { $in: accessibleEventIds };
  } else {
    const user = await userModel.findById(userObjectId).select("role").lean();
    if (!privilegedRoles.includes(user?.role ?? "")) {
      filter.$or = [
        { createdBy: userObjectId },
        { "managementUsers.userId": userObjectId },
      ];
    }
  }

  const events = await eventModel
    .find(filter)
    .select("title createdBy managementUsers")
    .populate("managementUsers.userId", "name email avatar")
    .populate("createdBy", "name email avatar")
    .lean();
  const members = new Map<string, any>();
  for (const event of events as any[]) {
    const assignments = [...(event.managementUsers ?? [])];
    if (
      event.createdBy &&
      !assignments.some(
        (member) =>
          member.userId?._id?.toString() === event.createdBy._id?.toString()
      )
    ) {
      assignments.unshift({
        userId: event.createdBy,
        role: "EVENT_OWNER",
        assignedAt: event.createdAt,
      });
    }
    for (const assignment of assignments) {
      const member = assignment.userId;
      if (!member?._id) continue;
      const key = member._id.toString();
      const current = members.get(key) ?? {
        userId: key,
        name: member.name,
        email: member.email,
        avatar: member.avatar ?? "",
        events: [],
      };
      current.events.push({
        eventId: event._id.toString(),
        eventTitle: event.title,
        role: assignment.role,
        assignedAt: assignment.assignedAt,
      });
      members.set(key, current);
    }
  }
  return Array.from(members.values()).sort((a, b) =>
    a.name.localeCompare(b.name)
  );
}

async function queryEOMEvents(
  filter: Record<string, unknown> = {},
  options: { page?: number; limit?: number; [key: string]: unknown } = {}
) {
  const { page = 1, limit = 10 } = options;
  const skip = (page - 1) * limit;
  const now = new Date();

  const pipeline: mongoose.PipelineStage[] = [
    { $match: filter },
    {
      $addFields: {
        totalSold: { $sum: "$tickets.sold" },
        totalTickets: { $sum: "$tickets.total" },
        daysUntilEvent: {
          $ceil: {
            $divide: [
              {
                $subtract: [
                  { $arrayElemAt: ["$schedule.occurrences.start", 0] },
                  now,
                ],
              },
              86400000,
            ],
          },
        },
        daysSinceCreated: {
          $ceil: {
            $divide: [{ $subtract: [now, "$createdAt"] }, 86400000],
          },
        },
      },
    },
    {
      $addFields: {
        ticketSoldRatio: {
          $cond: [
            { $gt: ["$totalTickets", 0] },
            { $divide: ["$totalSold", "$totalTickets"] },
            0,
          ],
        },
        recency: {
          $divide: [
            1,
            {
              $add: [
                1,
                { $multiply: [{ $ifNull: ["$daysSinceCreated", 30] }, 0.1] },
              ],
            },
          ],
        },
      },
    },
    {
      $addFields: {
        score: {
          $add: [
            { $cond: ["$isFeatured", 0.3, 0] },
            { $multiply: ["$ticketSoldRatio", 0.4] },
            { $cond: ["$isFree", 0.15, 0] },
            { $multiply: ["$recency", 0.15] },
          ],
        },
      },
    },
    { $sort: { score: -1 } },
    {
      $facet: {
        metadata: [{ $count: "total" }],
        results: [{ $skip: skip }, { $limit: limit }],
      },
    },
  ];

  const aggregationResult = await eventModel.aggregate(pipeline);
  const totalResults = aggregationResult[0]?.metadata?.[0]?.total ?? 0;
  const results = aggregationResult[0]?.results ?? [];

  return {
    results,
    page,
    limit,
    totalPages: Math.ceil(totalResults / limit),
    totalResults,
  };
}

async function queryEventsSortedByPrice(
  filter: Record<string, unknown> = {},
  options: { page?: number; limit?: number; [key: string]: unknown } = {},
  priceSort: "asc" | "desc" = "asc"
) {
  const limit = options.limit && options.limit > 0 ? Number(options.limit) : 6;
  const page = options.page && options.page > 0 ? Number(options.page) : 1;
  const skip = (page - 1) * limit;
  const direction = priceSort === "desc" ? -1 : 1;

  const pipeline: mongoose.PipelineStage[] = [
    { $match: filter },
    {
      $addFields: {
        minPrice: { $min: "$tickets.price" },
      },
    },
    // Free events (no ticket price) sort as 0
    {
      $addFields: {
        sortPrice: { $ifNull: ["$minPrice", 0] },
      },
    },
    { $sort: { sortPrice: direction } },
    {
      $facet: {
        metadata: [{ $count: "total" }],
        results: [{ $skip: skip }, { $limit: limit }],
      },
    },
  ];

  const aggregationResult = await eventModel.aggregate(pipeline);
  const totalResults = aggregationResult[0]?.metadata?.[0]?.total ?? 0;
  const results = aggregationResult[0]?.results ?? [];

  return {
    results,
    page,
    limit,
    totalPages: Math.ceil(totalResults / limit),
    totalResults,
  };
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

  const resolvedPayload: Record<string, unknown> = { ...payload };

  if (payload.isFree) {
    resolvedPayload.currency = null;
  }

  if (!payload.isExternalEvent) {
    resolvedPayload.redirectLink = null;
  }

  if (payload.tickets) {
    resolvedPayload.tickets = payload.tickets.map((ticket) => {
      const existing = eventDoc.tickets.find(
        (t) => t.variant === ticket.variant
      );

      return {
        variant: ticket.variant,
        price: payload.isFree ? 0 : ticket.price,
        bookingFee: payload.isFree ? 0 : ticket.bookingFee,
        isLimited: ticket.isLimited,
        total: ticket.isLimited ? ticket.total : 0,
        sold: existing ? existing.sold : 0,
      };
    });
  }

  if (payload.title && payload.title !== eventDoc.title) {
    resolvedPayload.slug = await generateUniqueSlug(payload.title);
  }

  const updatedEventDoc = await eventModel.findByIdAndUpdate(
    id,
    resolvedPayload,
    {
      new: true,
    }
  );
  return updatedEventDoc;
}

async function changeEventStatusById(
  id: string,
  payload: eventValidation.ChangeEventStatusByIdRequest["body"]
) {
  const formattedPayload: Record<string, unknown> = { ...payload };

  if (payload.status !== EventStatusEnum.PUBLISHED) {
    formattedPayload.isFeatured = false;
  }

  return await eventModel.findByIdAndUpdate(id, formattedPayload, {
    new: true,
  });
}

async function submitEventForReview(id: string, requesterId?: string) {
  const event = await eventModel.findById(id);
  if (!event) {
    throw new ApiError(httpStatus.NOT_FOUND, "Event not found");
  }
  if (requesterId && String(event.createdBy) !== String(requesterId)) {
    throw new ApiError(httpStatus.FORBIDDEN, "You do not own this event");
  }
  if (event.status !== EventStatusEnum.DRAFT) {
    throw new ApiError(
      httpStatus.BAD_REQUEST,
      "Only DRAFT events can be submitted for review"
    );
  }
  return await eventModel.findByIdAndUpdate(
    id,
    { status: EventStatusEnum.PENDING_REVIEW },
    { new: true }
  );
}

async function approveEvent(id: string) {
  const event = await eventModel.findById(id);
  if (!event) {
    throw new ApiError(httpStatus.NOT_FOUND, "Event not found");
  }
  if (event.status !== EventStatusEnum.PENDING_REVIEW) {
    throw new ApiError(
      httpStatus.BAD_REQUEST,
      "Only PENDING_REVIEW events can be approved"
    );
  }
  return await eventModel.findByIdAndUpdate(
    id,
    { status: EventStatusEnum.PUBLISHED },
    { new: true }
  );
}

async function rejectEvent(id: string) {
  const event = await eventModel.findById(id);
  if (!event) {
    throw new ApiError(httpStatus.NOT_FOUND, "Event not found");
  }
  if (event.status !== EventStatusEnum.PENDING_REVIEW) {
    throw new ApiError(
      httpStatus.BAD_REQUEST,
      "Only PENDING_REVIEW events can be rejected"
    );
  }
  return await eventModel.findByIdAndUpdate(
    id,
    { status: EventStatusEnum.DRAFT },
    { new: true }
  );
}

async function featureEventById(
  id: string,
  payload: eventValidation.FeatureEventByIdRequest["body"]
) {
  const updatePayload: Record<string, boolean> = {};

  if (payload.isFeatured !== undefined) {
    updatePayload.isFeatured = payload.isFeatured;
  }

  if (payload.isEOM !== undefined) {
    updatePayload.isEOM = payload.isEOM;
  }

  return await eventModel.findByIdAndUpdate(id, updatePayload, {
    new: true,
  });
}


async function deleteEventById(id: string) {
  const event = await getEventById(id);
  if (!event) {
    throw new ApiError(httpStatus.NOT_FOUND, "Event not found");
  }
  event.isDeleted = true;
  event.deletedAt = new Date();
  await event.save();
  return event;
}


export {
  createEvent,
  queryEvents,
  getAccessibleEventTeams,
  queryEventsSortedByPrice,
  queryEOMEvents,
  getEventBySlug,
  getEventById,
  updateEventById,
  changeEventStatusById,
  submitEventForReview,
  approveEvent,
  rejectEvent,
  featureEventById,
  deleteEventById,
};
