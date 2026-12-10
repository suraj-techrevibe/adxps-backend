import Stripe from "stripe";
import slugify from "slugify";
import mongoose from "mongoose";
import { isBefore } from "date-fns";
import httpStatus from "http-status";
import { customAlphabet, nanoid } from "nanoid";

import {
  eventBookingModel,
  eventGalleryImageModel,
  eventModel,
  userModel,
  HydratedEvent,
  HydratedEventBooking,
} from "../models";
import {
  EventBookingByAdminCreatePayload,
  EventBookingCreatePayload,
  FreeEventBookingCreatePayload,
} from "../lib/types";
import {
  EventBookingTicketStatusEnum,
  EventStatusEnum,
  LoyaltyTransactionSourceEnum,
  EventBookingPaymentStatusEnum,
  StripePaymentActionEnum,
} from "../lib/enums";
import { logger } from "../utils/logger";
import { ApiError } from "../utils/apiError";
import { eventValidation } from "../validations";
import { dispatchDomainEmail } from "../queues/queues";
import * as loyaltyService from "./loyalty.service";
import * as stripeService from "./stripe.service";
import * as eventPromotionService from "./eventPromotion.service";
import { config } from "../constants/config";
import { eventBookingPaymentStatusTransitions } from "../constants/eventBookingPaymentStatusTransitions";
import { eventBookingTicketStatusTransitions } from "../constants/eventBookingTicketStatusTransitions";
import { eventContactMessageModel } from "../models/eventContactMessage.model";
import { calculateEventNetAmount } from "../helpers/calculateEventNetAmount";
import {
  eventPermissions,
  eventRolePermissions,
  eventRoles,
  isEventRoleKey,
} from "../constants/eventRbac";

type PaidTicketPaymentIntent = Pick<
  Stripe.PaymentIntent,
  "id" | "amount" | "currency" | "payment_method_types"
>;

type PaidTicketCheckoutLineItem = {
  description?: string | null;
  quantity?: number | null;
  price?: { unit_amount?: number | null } | null;
};

type PaidTicketCheckoutSession = Pick<
  Stripe.Checkout.Session,
  "id" | "metadata"
> & {
  customer_details: Pick<
    NonNullable<Stripe.Checkout.Session["customer_details"]>,
    "name" | "email" | "phone"
  > | null;
  line_items?: { data: PaidTicketCheckoutLineItem[] } | null;
};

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
  const resolvedPayload: Record<string, any> = { ...payload };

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

  resolvedPayload.slug = await generateUniqueSlug(resolvedPayload.title);

  if (resolvedPayload.createdBy) {
    resolvedPayload.managementUsers = [
      {
        userId: new mongoose.Types.ObjectId(resolvedPayload.createdBy),
        role: eventRoles.OWNER,
        assignedAt: new Date(),
      },
    ];
  }

  return await eventModel.create(resolvedPayload);
}

async function queryEvents(
  filter: Record<string, any> = {},
  options: Record<string, any> = {}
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
  const filter: Record<string, any> = { isDeleted: { $ne: true } };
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
  filter: Record<string, any> = {},
  options: Record<string, any> = {}
) {
  const { page = 1, limit = 10 } = options;
  const skip = (page - 1) * limit;
  const now = new Date();

  const pipeline: any[] = [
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
  filter: Record<string, any> = {},
  options: Record<string, any> = {},
  priceSort: "asc" | "desc" = "asc"
) {
  const limit = options.limit && options.limit > 0 ? Number(options.limit) : 6;
  const page = options.page && options.page > 0 ? Number(options.page) : 1;
  const skip = (page - 1) * limit;
  const direction = priceSort === "desc" ? -1 : 1;

  const pipeline: any[] = [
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

  const resolvedPayload: Record<string, any> = { ...payload };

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
  const formattedPayload: any = { ...payload };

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

async function updateEventTicketSales(
  eventBookingInfo: HydratedEventBooking,
  mongoClientSession: mongoose.mongo.ClientSession
) {
  const eventTicketMap = new Map<string, number>();

  for (const ticket of eventBookingInfo.tickets) {
    eventTicketMap.set(
      ticket.variant,
      (eventTicketMap.get(ticket.variant) || 0) + 1
    );
  }

  const bulkOperations = Array.from(eventTicketMap.entries()).map(
    ([variant, quantity]) => ({
      updateOne: {
        filter: {
          _id: eventBookingInfo.eventId,
          "tickets.variant": variant,
        },
        update: { $inc: { "tickets.$.sold": quantity } },
      },
    })
  );

  const result = await eventModel.bulkWrite(bulkOperations, {
    session: mongoClientSession,
  });
  return result;
}

async function getEventBookingRef(): Promise<string> {
  const MAX_ATTEMPTS = 10;

  const alphabet = "0123456789";
  const nanoid = customAlphabet(alphabet, 12);

  for (let attempts = 0; attempts < MAX_ATTEMPTS; attempts++) {
    const ref = nanoid();

    const exists = await eventBookingModel.exists({
      referenceNumber: ref,
    });

    if (!exists) {
      return ref;
    }
  }

  throw new ApiError(
    httpStatus.INTERNAL_SERVER_ERROR,
    "Failed to generate unique reference number"
  );
}

function isDuplicateKeyError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === 11000
  );
}

async function buyEventTickets(
  paymentIntent: PaidTicketPaymentIntent,
  checkoutSession: PaidTicketCheckoutSession
) {
  const mongoClientSession = await mongoose.startSession();
  mongoClientSession.startTransaction();

  try {
    const existingBooking = await eventBookingModel
      .findOne({ sessionId: checkoutSession.id })
      .session(mongoClientSession);
    if (existingBooking) {
      const existingEvent = await getEventById(
        existingBooking.eventId.toString()
      );
      await mongoClientSession.commitTransaction();
      return {
        eventDoc: existingEvent!,
        eventBookingDoc: existingBooking,
        created: false,
      };
    }

    const eventDoc = await getEventById(
      checkoutSession.metadata?.eventId ?? ""
    );

    if (!eventDoc) {
      throw new ApiError(
        httpStatus.NOT_FOUND,
        "Event not found for the given eventId from checkoutSession's metatag"
      );
    }

    let totalBookingFee = 0;
    const ticketPayloads: EventBookingCreatePayload["tickets"] = [];

    for (const item of checkoutSession.line_items?.data ?? []) {
      const quantity = item.quantity;
      const variant = item.description
        ? item.description.split("-")[0].trim()
        : "";
      const unitAmount = item.price?.unit_amount;

      if (!quantity) {
        throw new ApiError(
          httpStatus.BAD_REQUEST,
          "Ticket quantity is missing from lineItems"
        );
      }

      if (!Number.isInteger(quantity) || quantity <= 0) {
        throw new ApiError(
          httpStatus.BAD_REQUEST,
          "Ticket quantity is invalid from lineItems"
        );
      }

      if (variant.length === 0) {
        throw new ApiError(
          httpStatus.BAD_REQUEST,
          "Ticket variant is missing from lineItems"
        );
      }

      if (!unitAmount) {
        throw new ApiError(
          httpStatus.BAD_REQUEST,
          "Ticket unit amount is missing from lineItems"
        );
      }

      if (variant.toLowerCase().includes("booking fee")) {
        totalBookingFee = unitAmount;
        continue;
      }

      const ticket = eventDoc.tickets.find((t) => t.variant === variant);

      if (!ticket) {
        throw new ApiError(httpStatus.NOT_FOUND, "Ticket variant not found");
      }

      if (ticket.isLimited && ticket.sold + quantity > ticket.total) {
        throw new Error("Not enough tickets available");
      }

      const alphabet = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ";
      const nanoid = customAlphabet(alphabet, 21);

      for (let i = 0; i < quantity; i++) {
        const uniqueId = "TKT_" + nanoid();
        ticketPayloads.push({
          id: uniqueId,
          variant,
          price: unitAmount / 100,
          status: EventBookingTicketStatusEnum.VALID,
        });
      }
    }

    const refNum = await getEventBookingRef();
    const amountBreakdown = calculateEventNetAmount(
      paymentIntent.amount / 100,
      eventDoc.platformFeePercent
    );

    const payload: EventBookingCreatePayload = {
      referenceNumber: refNum,
      eventId: eventDoc.id,
      customer: {
        name: checkoutSession.customer_details?.name ?? "",
        email: checkoutSession.customer_details?.email ?? "",
        phone: checkoutSession.customer_details?.phone ?? "",
      },
      currency: paymentIntent.currency.toUpperCase(),
      totalAmount: paymentIntent.amount / 100,
      subtotalAmount: Number(
        checkoutSession.metadata?.subtotalAmount ?? paymentIntent.amount / 100
      ),
      discountAmount: Number(checkoutSession.metadata?.discountAmount ?? 0),
      promotionId: checkoutSession.metadata?.promotionId ?? null,
      promotionCode: checkoutSession.metadata?.promotionCode ?? null,
      totalBookingFee: totalBookingFee / 100,
      ...amountBreakdown,
      tickets: ticketPayloads,
      payment: {
        method: paymentIntent.payment_method_types[0].toUpperCase(),
        status: EventBookingPaymentStatusEnum.PAID,
      },
      paymentIntentId: paymentIntent.id,
      sessionId: checkoutSession.id,
      expiredAt: new Date(
        eventDoc.schedule.occurrences[eventDoc.schedule.occurrences.length - 1]
          ?.end
      ).toISOString(),
      userId: checkoutSession.metadata?.userId ?? null,
      isAdminBooking: false,
    };

    const eventBookingDocs = await eventBookingModel.create([payload], {
      session: mongoClientSession,
    });
    const eventBookingDoc = eventBookingDocs[0];
    await updateEventTicketSales(eventBookingDoc, mongoClientSession);

    if (checkoutSession.metadata?.promotionId) {
      await eventPromotionService.reservePromotionUsage(
        checkoutSession.metadata.promotionId,
        Number(checkoutSession.metadata.discountAmount ?? 0),
        mongoClientSession
      );
    }

    if (eventBookingDoc.userId) {
      await Promise.all(
        eventBookingDoc.tickets.map((ticket) =>
          loyaltyService.earnLoyaltyPoints(
            eventBookingDoc.userId?.toString() ?? "",
            LoyaltyTransactionSourceEnum.EVENT_BOOKING,
            ticket.id,
            mongoClientSession
          )
        )
      );
    }

    await mongoClientSession.commitTransaction();

    return {
      eventDoc,
      eventBookingDoc: eventBookingDocs[0],
      created: true,
    };
  } catch (error) {
    await mongoClientSession.abortTransaction();

    if (isDuplicateKeyError(error)) {
      const existingBooking = await eventBookingModel.findOne({
        $or: [
          { sessionId: checkoutSession.id },
          { paymentIntentId: paymentIntent.id },
        ],
      });
      if (existingBooking) {
        const existingEvent = await getEventById(
          existingBooking.eventId.toString()
        );
        if (existingEvent) {
          return {
            eventDoc: existingEvent,
            eventBookingDoc: existingBooking,
            created: false,
          };
        }
      }
    }

    const errorMessage =
      error instanceof ApiError && error.message
        ? error.message
        : "Failed to book event tickets";
    const errorStatusCode =
      error instanceof ApiError && error.statusCode
        ? error.statusCode
        : httpStatus.BAD_REQUEST;

    logger.error(
      `${errorMessage}: ${error instanceof Error ? error.stack || error.message : String(error)}`
    );
    throw new ApiError(errorStatusCode, errorMessage);
  } finally {
    mongoClientSession.endSession();
  }
}

async function createEventBookingByAdmin(
  eventId: string,
  adminId: string,
  payload: eventValidation.CreateEventBookingByAdminRequest["body"]
) {
  const mongoClientSession = await mongoose.startSession();
  mongoClientSession.startTransaction();

  try {
    const eventDoc = await getEventById(eventId);

    if (!eventDoc) {
      throw new ApiError(
        httpStatus.NOT_FOUND,
        "No event found with the provided id"
      );
    }

    if (eventDoc.status !== EventStatusEnum.PUBLISHED) {
      throw new ApiError(httpStatus.FORBIDDEN, "Event is not published");
    }

    if (eventDoc.isFree) {
      throw new ApiError(httpStatus.FORBIDDEN, "Event is free");
    }

    if (eventDoc.isExternalEvent) {
      throw new ApiError(httpStatus.FORBIDDEN, "Event is external");
    }

    if (!eventDoc.currency) {
      throw new ApiError(httpStatus.FORBIDDEN, "Event currency is not set");
    }

    if (eventDoc.tickets.length === 0) {
      throw new ApiError(
        httpStatus.FORBIDDEN,
        "Event doesnot have any tickets"
      );
    }

    if (eventDoc.schedule.occurrences.length === 0) {
      throw new ApiError(
        httpStatus.FORBIDDEN,
        "Event doesnot have any schedule details"
      );
    }

    if (
      isBefore(
        new Date(
          eventDoc.schedule.occurrences[
            eventDoc.schedule.occurrences.length - 1
          ]?.end
        ),
        new Date()
      )
    ) {
      throw new ApiError(httpStatus.FORBIDDEN, "Event has already ended");
    }

    const ticketPayloads = [];

    for (const item of payload.tickets) {
      const ticket = eventDoc.tickets.find((t) => t.variant === item.variant);

      if (!ticket) {
        throw new ApiError(httpStatus.NOT_FOUND, "Ticket variant not found");
      }

      if (ticket.isLimited && ticket.sold + item.quantity > ticket.total) {
        throw new ApiError(
          httpStatus.FORBIDDEN,
          "Not enough tickets available"
        );
      }

      for (let i = 0; i < item.quantity; i++) {
        const uniqueId = "TKT_" + crypto.randomUUID().replace(/-/g, "").trim();
        ticketPayloads.push({
          id: uniqueId,
          variant: item.variant,
          price: ticket.price,
          status: EventBookingTicketStatusEnum.VALID,
        });
      }
    }

    const refNum = await getEventBookingRef();

    const parsedPayload: EventBookingByAdminCreatePayload = {
      referenceNumber: refNum,
      eventId: eventDoc.id,
      customer: payload.customer as any,
      currency: eventDoc.currency ?? "",
      totalAmount: ticketPayloads.reduce((sum, t) => sum + t.price, 0),
      tickets: ticketPayloads,
      payment: {
        method: payload.paymentMethod,
        status: EventBookingPaymentStatusEnum.PENDING,
      },
      expiredAt: new Date(
        eventDoc.schedule.occurrences[eventDoc.schedule.occurrences.length - 1]
          ?.end
      ).toISOString(),
      userId: adminId,
      isAdminBooking: true,
    };

    const eventBookingDocs = await eventBookingModel.create([parsedPayload], {
      session: mongoClientSession,
    });
    await updateEventTicketSales(eventBookingDocs[0], mongoClientSession);

    await mongoClientSession.commitTransaction();
    return eventBookingDocs[0];
  } catch (error) {
    await mongoClientSession.abortTransaction();

    const errorMessage =
      error instanceof ApiError && error.message
        ? error.message
        : "Failed to create event booking";
    const errorStatusCode =
      error instanceof ApiError && error.statusCode
        ? error.statusCode
        : httpStatus.BAD_REQUEST;

    logger.error(
      `${errorMessage}: ${error instanceof Error ? error.stack || error.message : String(error)}`
    );
    throw new ApiError(errorStatusCode, errorMessage);
  } finally {
    mongoClientSession.endSession();
  }
}

async function reserveFreeEvent(
  eventDoc: HydratedEvent,
  payload: eventValidation.ReserveFreeEventRequest["body"],
  userId: string | null
) {
  const mongoClientSession = await mongoose.startSession();
  mongoClientSession.startTransaction();

  try {
    const ticketPayloads = [];

    const ticket = eventDoc.tickets.find(
      (t) => t.variant === payload.ticketVariant
    );

    if (!ticket) {
      throw new ApiError(httpStatus.NOT_FOUND, "Ticket variant not found");
    }

    if (ticket.isLimited && ticket.sold + 1 > ticket.total) {
      throw new ApiError(httpStatus.FORBIDDEN, "Not enough tickets available");
    }

    const uniqueId = "TKT_" + crypto.randomUUID().replace(/-/g, "").trim();
    ticketPayloads.push({
      id: uniqueId,
      variant: payload.ticketVariant,
      price: ticket.price,
      status: EventBookingTicketStatusEnum.VALID,
    });

    const refNum = await getEventBookingRef();

    const resolvedPayload: FreeEventBookingCreatePayload = {
      referenceNumber: refNum,
      eventId: eventDoc.id,
      customer: payload.customer as any,
      tickets: ticketPayloads,
      payment: {
        method: "NONE",
        status: EventBookingPaymentStatusEnum.PAID,
      },
      expiredAt: new Date(
        eventDoc.schedule.occurrences[eventDoc.schedule.occurrences.length - 1]
          ?.end
      ).toISOString(),
      userId,
      isAdminBooking: false,
    };

    const eventBookingDocs = await eventBookingModel.create([resolvedPayload], {
      session: mongoClientSession,
    });

    if (ticket.isLimited) {
      await updateEventTicketSales(eventBookingDocs[0], mongoClientSession);
    }

    await mongoClientSession.commitTransaction();
    return eventBookingDocs[0];
  } catch (error) {
    await mongoClientSession.abortTransaction();

    const errorMessage =
      error instanceof ApiError && error.message
        ? error.message
        : "Failed to reserve seat";
    const errorStatusCode =
      error instanceof ApiError && error.statusCode
        ? error.statusCode
        : httpStatus.BAD_REQUEST;

    logger.error(
      `${errorMessage}: ${error instanceof Error ? error.stack || error.message : String(error)}`
    );
    throw new ApiError(errorStatusCode, errorMessage);
  } finally {
    mongoClientSession.endSession();
  }
}

async function inviteGuestToEvent(
  eventId: string,
  adminId: string,
  payload: { email: string; name?: string; phone?: string }
) {
  const eventDoc = await getEventById(eventId);

  if (!eventDoc) {
    throw new ApiError(
      httpStatus.NOT_FOUND,
      "No event found with the provided id"
    );
  }

  if (eventDoc.status !== EventStatusEnum.PUBLISHED) {
    throw new ApiError(httpStatus.FORBIDDEN, "Event is not published");
  }

  if (eventDoc.isExternalEvent) {
    throw new ApiError(httpStatus.FORBIDDEN, "Event is external");
  }

  if (eventDoc.schedule.occurrences.length === 0) {
    throw new ApiError(
      httpStatus.FORBIDDEN,
      "Event does not have any schedule details"
    );
  }

  if (
    isBefore(
      new Date(
        eventDoc.schedule.occurrences[eventDoc.schedule.occurrences.length - 1]
          ?.end
      ),
      new Date()
    )
  ) {
    throw new ApiError(httpStatus.FORBIDDEN, "Event has already ended");
  }

  const uniqueId = "TKT_" + crypto.randomUUID().replace(/-/g, "").trim();
  const refNum = await getEventBookingRef();

  const ticketPayload = {
    id: uniqueId,
    variant: "Guest",
    price: 0,
    status: EventBookingTicketStatusEnum.VALID,
  };

  const parsedPayload = {
    referenceNumber: refNum,
    eventId: eventDoc.id,
    customer: {
      name: payload.name || "Guest",
      email: payload.email,
      phone: payload.phone || "",
    },
    tickets: [ticketPayload],
    payment: {
      method: "FREE",
      status: EventBookingPaymentStatusEnum.PAID,
    },
    expiredAt: new Date(
      eventDoc.schedule.occurrences[eventDoc.schedule.occurrences.length - 1]
        ?.end
    ).toISOString(),
    userId: adminId,
    isAdminBooking: true,
  };

  const eventBookingDoc = await eventBookingModel.create(parsedPayload);

  eventDoc.guests.push({
    name: payload.name || "Guest",
    role: payload.email,
    phone: payload.phone || "",
  });
  await eventDoc.save();

  dispatchDomainEmail("event-guest-invitation", { eventDoc, eventBookingDoc });

  return eventBookingDoc;
}

async function queryEventBookings(
  filter: Record<string, any> = {},
  options: Record<string, any> = {}
) {
  filter.isDeleted = { $ne: true };
  const paginated = await eventBookingModel.paginate(filter, options);
  await Promise.all(
    paginated.results.map(async (booking) => {
      if (
        booking.payment.method === "CARD" &&
        booking.totalAmount > 0 &&
        booking.netAmount <= 0
      ) {
        const event = await eventModel
          .findById(booking.eventId)
          .select("platformFeePercent");
        Object.assign(
          booking,
          calculateEventNetAmount(
            booking.totalAmount,
            event?.platformFeePercent
          )
        );
      }
    })
  );
  return paginated;
}

async function getEventBookingChargeStats(filter: Record<string, any> = {}) {
  const paidCardCondition = {
    "payment.status": EventBookingPaymentStatusEnum.PAID,
    "payment.method": "CARD",
  };
  const activeCondition = { isDeleted: { $ne: true } };
  const paidCardFilter = {
    $and: [
      ...(Object.keys(filter).length ? [filter] : []),
      activeCondition,
      paidCardCondition,
    ],
  };
  const bookings = await eventBookingModel.find(paidCardFilter).lean();
  const eventIds = [
    ...new Set(bookings.map((booking) => booking.eventId.toString())),
  ];
  const events = await eventModel
    .find({ _id: { $in: eventIds } })
    .select("platformFeePercent")
    .lean();
  const platformFeeByEventId = new Map(
    events.map((event) => [event._id.toString(), event.platformFeePercent])
  );

  return bookings.reduce(
    (stats, booking) => {
      const breakdown =
        booking.netAmount > 0
          ? booking
          : calculateEventNetAmount(
              booking.totalAmount,
              platformFeeByEventId.get(booking.eventId.toString())
            );

      stats.transactionCount += 1;
      stats.grossAmount += breakdown.grossAmount;
      stats.stripeProcessingFee += breakdown.stripeProcessingFee;
      stats.gstAmount += breakdown.gstAmount;
      stats.platformFeeAmount += breakdown.platformFeeAmount;
      stats.netAmount += breakdown.netAmount;
      return stats;
    },
    {
      transactionCount: 0,
      grossAmount: 0,
      stripeProcessingFee: 0,
      gstAmount: 0,
      platformFeeAmount: 0,
      netAmount: 0,
    }
  );
}

async function countEventBookingTickets(filter: Record<string, any> = {}) {
  const match: Record<string, any> = { ...filter, isDeleted: { $ne: true } };

  // Aggregations don't auto-cast like find() does, so eventId strings must be
  // converted to ObjectId or the $match silently matches nothing.
  const toObjectId = (value: any) =>
    mongoose.isValidObjectId(value)
      ? new mongoose.Types.ObjectId(String(value))
      : value;

  const castEventIdQuery = (
    query: Record<string, any>
  ): Record<string, any> => {
    if (!query.eventId) return query;
    const { eventId, ...rest } = query;
    return {
      ...rest,
      eventId:
        typeof eventId === "object" &&
        eventId !== null &&
        Array.isArray(eventId.$in)
          ? { $in: eventId.$in.map(toObjectId) }
          : toObjectId(eventId),
    };
  };

  if (Array.isArray(match.$and)) {
    match.$and = match.$and.map(castEventIdQuery);
  } else {
    Object.assign(match, castEventIdQuery(match));
  }

  const statusCounts = await eventBookingModel.aggregate([
    { $match: match },
    { $unwind: "$tickets" },
    { $group: { _id: "$tickets.status", count: { $sum: 1 } } },
  ]);

  const counts: Record<string, number> = {};
  for (const status of Object.values(EventBookingTicketStatusEnum)) {
    counts[status] = 0;
  }
  for (const row of statusCounts) {
    if (row._id && row._id in counts) {
      counts[row._id] = row.count;
    }
  }
  return counts;
}

async function countEventBookingPayments(filter: Record<string, any> = {}) {
  const rows = await eventBookingModel.aggregate([
    { $match: { ...filter, isDeleted: { $ne: true } } },
    { $group: { _id: "$payment.status", count: { $sum: 1 } } },
  ]);

  const counts: Record<string, number> = {};
  for (const status of Object.values(EventBookingPaymentStatusEnum)) {
    counts[status] = 0;
  }
  for (const row of rows) {
    if (row._id && row._id in counts) {
      counts[row._id] = row.count;
    }
  }
  return counts;
}

async function getEventBookingById(id: string) {
  const booking = await eventBookingModel.findById(id).populate("userId");
  if (
    booking &&
    booking.payment.method === "CARD" &&
    booking.totalAmount > 0 &&
    booking.netAmount <= 0
  ) {
    const event = await eventModel
      .findById(booking.eventId)
      .select("platformFeePercent");
    Object.assign(
      booking,
      calculateEventNetAmount(booking.totalAmount, event?.platformFeePercent)
    );
  }
  return booking;
}

async function getPublicTicketByBookingId(id: string) {
  const booking = await eventBookingModel.findById(id);
  if (!booking) return null;
  const event = await eventModel.findById(booking.eventId);
  if (!event) return null;
  return { booking, event };
}

async function getEventBookingByTicketId(ticketId: string) {
  return await eventBookingModel
    .findOne({ "tickets.id": ticketId })
    .populate("userId");
}

async function changeEventBookingPaymentById(
  id: string,
  payload: eventValidation.ChangeEventBookingPaymentByIdRequest["body"]
) {
  const mongoClientSession = await mongoose.startSession();
  mongoClientSession.startTransaction();

  try {
    const eventBookingDoc = await getEventBookingById(id);

    if (!eventBookingDoc) {
      throw new ApiError(httpStatus.NOT_FOUND, "No booking found");
    }

    const resolvedPayload: Record<string, any> = {};

    if (payload.method !== undefined) {
      resolvedPayload["payment.method"] = payload.method;
    }

    if (payload.status) {
      const allowedStatuses =
        eventBookingPaymentStatusTransitions[eventBookingDoc.payment.status];

      if (!allowedStatuses.includes(payload.status)) {
        throw new Error(
          `Invalid payment status transition: ${eventBookingDoc.payment.status} → ${payload.status}`
        );
      }

      if (payload.status === EventBookingPaymentStatusEnum.FAILED) {
        if (
          eventBookingDoc.payment.status ===
          EventBookingPaymentStatusEnum.PENDING
        ) {
          resolvedPayload["tickets.$[].status"] =
            EventBookingTicketStatusEnum.CANCELLED;

          if (eventBookingDoc.userId && !eventBookingDoc.isAdminBooking) {
            await Promise.all(
              eventBookingDoc.tickets.map((ticket) =>
                loyaltyService.cancelLoyaltyPoints(
                  eventBookingDoc.userId?.id.toString() ?? "",
                  LoyaltyTransactionSourceEnum.EVENT_BOOKING,
                  ticket.id,
                  mongoClientSession
                )
              )
            );
          }
        }
      }

      if (
        (payload.status === EventBookingPaymentStatusEnum.FAILED ||
          payload.status === EventBookingPaymentStatusEnum.REFUNDED) &&
        eventBookingDoc.payment.status === EventBookingPaymentStatusEnum.PAID
      ) {
        resolvedPayload["tickets.$[].status"] =
          EventBookingTicketStatusEnum.REFUNDED;

        if (eventBookingDoc.userId && !eventBookingDoc.isAdminBooking) {
          await Promise.all(
            eventBookingDoc.tickets.map((ticket) =>
              loyaltyService.refundLoyaltyPoints(
                eventBookingDoc.userId?.id.toString() ?? "",
                LoyaltyTransactionSourceEnum.EVENT_BOOKING,
                ticket.id,
                mongoClientSession
              )
            )
          );
        }
        if (eventBookingDoc.promotionId) {
          await eventPromotionService.releasePromotionUsage(
            eventBookingDoc.promotionId.toString(),
            eventBookingDoc.discountAmount,
            mongoClientSession
          );
        }
      }

      resolvedPayload["payment.status"] = payload.status;
    }

    const updatedEventBookingDoc = await eventBookingModel
      .findByIdAndUpdate(
        id,
        {
          $set: resolvedPayload,
        },
        { new: true, session: mongoClientSession }
      )
      .populate("userId");
    await mongoClientSession.commitTransaction();

    return updatedEventBookingDoc;
  } catch (error) {
    await mongoClientSession.abortTransaction();

    const errorMessage =
      error instanceof ApiError && error.message
        ? error.message
        : "Failed to change event ticket status";
    const errorStatusCode =
      error instanceof ApiError && error.statusCode
        ? error.statusCode
        : httpStatus.BAD_REQUEST;

    logger.error(
      `${errorMessage}: ${error instanceof Error ? error.stack || error.message : String(error)}`
    );
    throw new ApiError(errorStatusCode, errorMessage);
  } finally {
    mongoClientSession.endSession();
  }
}

async function updateEventBookingPaymentStatusByPaymentIntentId(
  paymentIntentId: string,
  status: EventBookingPaymentStatusEnum
) {
  const booking = await eventBookingModel.findOne({ paymentIntentId });
  if (!booking) {
    logger.warn(`No event booking found for payment intent ${paymentIntentId}`);
    return null;
  }

  if (booking.payment.status === status) return booking;

  return changeEventBookingPaymentById(booking.id, { status });
}

async function updateEventBookingRefund(
  paymentIntentId: string,
  refundedAmount: number,
  isFullyRefunded: boolean
) {
  const booking = await eventBookingModel.findOneAndUpdate(
    { paymentIntentId },
    { $max: { "payment.refundedAmount": refundedAmount } },
    { new: true }
  );

  if (!booking) {
    logger.warn(
      `No event booking found for refunded payment ${paymentIntentId}`
    );
    return null;
  }

  if (!isFullyRefunded) return booking;

  return updateEventBookingPaymentStatusByPaymentIntentId(
    paymentIntentId,
    EventBookingPaymentStatusEnum.REFUNDED
  );
}

async function updateEventBookingDispute(
  paymentIntentId: string,
  disputeId: string,
  disputeStatus: string
) {
  const booking = await eventBookingModel.findOneAndUpdate(
    { paymentIntentId },
    {
      $set: {
        "payment.disputeId": disputeId,
        "payment.disputeStatus": disputeStatus,
      },
    },
    { new: true }
  );

  if (!booking) {
    logger.warn(
      `No event booking found for disputed payment ${paymentIntentId}`
    );
  }
  return booking;
}

async function changeEventTicketStatusById(
  ticketId: string,
  payload: eventValidation.ChangeEventTicketStatusByIdRequest["body"]
) {
  const mongoClientSession = await mongoose.startSession();
  mongoClientSession.startTransaction();

  try {
    const eventBookingDoc = await getEventBookingByTicketId(ticketId);

    if (!eventBookingDoc) {
      throw new ApiError(httpStatus.NOT_FOUND, "No booking found");
    }

    const ticketInfo = eventBookingDoc.tickets.find((t) => t.id === ticketId);

    if (!ticketInfo) {
      throw new ApiError(httpStatus.NOT_FOUND, "No ticket found");
    }

    const allowedStatuses =
      eventBookingTicketStatusTransitions[ticketInfo.status];

    if (!allowedStatuses.includes(payload.status)) {
      throw new Error(
        `Invalid ticket status transition: ${ticketInfo?.status} → ${payload.status}`
      );
    }

    if (eventBookingDoc.userId && !eventBookingDoc.isAdminBooking) {
      if (payload.status === EventBookingTicketStatusEnum.CANCELLED) {
        await loyaltyService.cancelLoyaltyPoints(
          eventBookingDoc.userId.id.toString(),
          LoyaltyTransactionSourceEnum.EVENT_BOOKING,
          ticketId,
          mongoClientSession
        );
      }

      if (payload.status === EventBookingTicketStatusEnum.REFUNDED) {
        await loyaltyService.refundLoyaltyPoints(
          eventBookingDoc.userId.id.toString(),
          LoyaltyTransactionSourceEnum.EVENT_BOOKING,
          ticketId,
          mongoClientSession
        );
      }
    }

    const updatedEventBookingDoc = await eventBookingModel
      .findOneAndUpdate(
        { "tickets.id": ticketId },
        { $set: { "tickets.$.status": payload.status } },
        { new: true, session: mongoClientSession }
      )
      .populate("userId");

    await mongoClientSession.commitTransaction();
    return updatedEventBookingDoc;
  } catch (error) {
    await mongoClientSession.abortTransaction();

    const errorMessage =
      error instanceof ApiError && error.message
        ? error.message
        : "Failed to change event ticket status";
    const errorStatusCode =
      error instanceof ApiError && error.statusCode
        ? error.statusCode
        : httpStatus.BAD_REQUEST;

    logger.error(
      `${errorMessage}: ${error instanceof Error ? error.stack || error.message : String(error)}`
    );
    throw new ApiError(errorStatusCode, errorMessage);
  } finally {
    mongoClientSession.endSession();
  }
}

async function verifyEventTicketById(id: string) {
  const eventBookingDoc = await eventBookingModel
    .findOne({ "tickets.id": id })
    .populate("userId");

  if (!eventBookingDoc) {
    throw new ApiError(httpStatus.NOT_FOUND, "No event ticket found");
  }

  const ticket = eventBookingDoc.tickets.find((t) => t.id === id);

  if (!ticket) {
    throw new ApiError(httpStatus.NOT_FOUND, "No event ticket found");
  }

  if (ticket.status === EventBookingTicketStatusEnum.CHECKED_IN) {
    throw new ApiError(httpStatus.NOT_FOUND, "Event ticket already used");
  }

  if (ticket.status === EventBookingTicketStatusEnum.CANCELLED) {
    throw new ApiError(httpStatus.NOT_FOUND, "Event ticket was cancelled");
  }

  if (ticket.status === EventBookingTicketStatusEnum.REFUNDED) {
    throw new ApiError(httpStatus.NOT_FOUND, "Event ticket was refunded");
  }

  if (isBefore(eventBookingDoc.expiredAt, new Date())) {
    throw new ApiError(httpStatus.NOT_FOUND, "Event ticket expired");
  }

  ticket.status = EventBookingTicketStatusEnum.CHECKED_IN;
  await eventBookingDoc.save();
  return eventBookingDoc;
}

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
async function addEventGalleryImage(
  payload: eventValidation.AddEventGalleryImageRequest["body"]
) {
  const isActive = payload.isActive ?? true;
  const existingCount = await eventGalleryImageModel.countDocuments({
    isActive,
    isDeleted: { $ne: true },
  });

  let targetRank: number;

  if (payload.rank !== undefined) {
    // Clamp to valid insertion range [1, existingCount+1]
    targetRank = Math.max(1, Math.min(payload.rank, existingCount + 1));
    // Push every image of the same visibility group at targetRank and beyond one slot down
    await eventGalleryImageModel.updateMany(
      { isActive, isDeleted: { $ne: true }, rank: { $gte: targetRank } },
      { $inc: { rank: 1 } }
    );
  } else {
    targetRank = existingCount + 1;
  }

  return await eventGalleryImageModel.create({
    url: payload.url,
    rank: targetRank,
    isActive,
  });
}

/**
 * Re-ranks the non-deleted gallery images so that each visibility group
 * (visible / hidden) keeps a contiguous 1-based rank sequence.
 */
async function compactEventGalleryImageRanks() {
  for (const isActive of [true, false]) {
    const images = await eventGalleryImageModel
      .find({ isActive, isDeleted: { $ne: true } })
      .sort({ rank: 1, createdAt: 1 });

    for (let i = 0; i < images.length; i++) {
      if (images[i].rank !== i + 1) {
        await eventGalleryImageModel.findByIdAndUpdate(images[i]._id, {
          rank: i + 1,
        });
      }
    }
  }
}

async function queryEventGalleryImages(
  filter: Record<string, any> = {},
  options: Record<string, any> = {}
) {
  filter.isDeleted = { $ne: true };
  return await eventGalleryImageModel.paginate(filter, options);
}

async function getPublicEventGalleryImages() {
  return await eventGalleryImageModel
    .find({ isActive: true, isDeleted: { $ne: true } })
    .select("-eventId -caption")
    .sort({ rank: 1, createdAt: 1 });
}

/**
 * Updates non-positional fields (url, caption, isActive) only.
 * Use reorderEventGalleryImageById to change an image's rank.
 */
async function updateEventGalleryImageById(
  imageId: string,
  payload: eventValidation.UpdateEventGalleryImageByIdRequest["body"]
) {
  const imageDoc = await eventGalleryImageModel.findById(imageId);

  if (!imageDoc) {
    throw new ApiError(httpStatus.NOT_FOUND, "Gallery image not found");
  }

  const setFields: Record<string, any> = {};
  if (payload.url !== undefined) setFields.url = payload.url;
  if (payload.isActive !== undefined) setFields.isActive = payload.isActive;

  await eventGalleryImageModel.findByIdAndUpdate(
    imageId,
    { $set: setFields, $unset: { eventId: "", caption: "" } },
    { new: true }
  );

  // Re-rank after visibility change so each visibility group stays contiguous
  if (payload.isActive === false) {
    await compactEventGalleryImageRanks();
  } else if (payload.isActive === true) {
    // Append the newly visible image at the end of visible images
    const activeCount = await eventGalleryImageModel.countDocuments({
      isActive: true,
      isDeleted: { $ne: true },
    });
    await eventGalleryImageModel.findByIdAndUpdate(imageId, {
      rank: activeCount,
    });
    await compactEventGalleryImageRanks();
  }

  return await eventGalleryImageModel.findById(imageId);
}

/**
 * Moves an image to newRank, shifting the images of the same visibility group
 * between the old and new positions in the appropriate direction to keep ranks
 * contiguous.
 *
 * Moving up   (newRank < currentRank): images in [newRank, currentRank-1] shift +1
 * Moving down (newRank > currentRank): images in [currentRank+1, newRank]  shift -1
 */
async function reorderEventGalleryImageById(imageId: string, newRank: number) {
  const imageDoc = await eventGalleryImageModel.findById(imageId);

  if (!imageDoc) {
    throw new ApiError(httpStatus.NOT_FOUND, "Gallery image not found");
  }

  const currentRank = imageDoc.rank;
  const groupCount = await eventGalleryImageModel.countDocuments({
    isActive: imageDoc.isActive,
    isDeleted: { $ne: true },
  });
  const clampedRank = Math.max(1, Math.min(newRank, groupCount));

  if (clampedRank === currentRank) {
    return imageDoc;
  }

  if (clampedRank < currentRank) {
    // Moving up: shift the images between [clampedRank, currentRank-1] down by 1
    await eventGalleryImageModel.updateMany(
      {
        isActive: imageDoc.isActive,
        isDeleted: { $ne: true },
        rank: { $gte: clampedRank, $lt: currentRank },
      },
      { $inc: { rank: 1 } }
    );
  } else {
    // Moving down: shift the images between [currentRank+1, clampedRank] up by 1
    await eventGalleryImageModel.updateMany(
      {
        isActive: imageDoc.isActive,
        isDeleted: { $ne: true },
        rank: { $gt: currentRank, $lte: clampedRank },
      },
      { $inc: { rank: -1 } }
    );
  }

  return await eventGalleryImageModel.findByIdAndUpdate(
    imageId,
    { rank: clampedRank },
    { new: true }
  );
}

/**
 * Persists the full display order of the visible gallery images in a single
 * bulk write: the first id becomes rank 1, the second rank 2, and so on.
 */
async function reorderEventGalleryImages(ids: string[]) {
  const images = await eventGalleryImageModel
    .find({ _id: { $in: ids }, isDeleted: { $ne: true } })
    .select("_id isActive");

  if (images.length !== ids.length) {
    throw new ApiError(
      httpStatus.BAD_REQUEST,
      "One or more gallery images were not found"
    );
  }

  const notVisible = images.filter((image) => !image.isActive);
  if (notVisible.length > 0) {
    throw new ApiError(
      httpStatus.BAD_REQUEST,
      "Only visible gallery images can be reordered"
    );
  }

  const bulkOperations = ids.map((id, index) => ({
    updateOne: {
      filter: { _id: id },
      update: { $set: { rank: index + 1 } },
    },
  }));

  await eventGalleryImageModel.bulkWrite(bulkOperations);

  return await eventGalleryImageModel
    .find({ isActive: true, isDeleted: { $ne: true } })
    .select("-eventId -caption")
    .sort({ rank: 1, createdAt: 1 });
}

/**
 * Deletes an image and closes the rank gap so remaining images stay
 * in a contiguous 1-based sequence.
 */
async function deleteEventGalleryImageById(imageId: string) {
  const imageDoc = await eventGalleryImageModel.findById(imageId);

  if (!imageDoc) {
    throw new ApiError(httpStatus.NOT_FOUND, "Gallery image not found");
  }

  imageDoc.isDeleted = true;
  imageDoc.deletedAt = new Date();
  imageDoc.rank = 0;
  await imageDoc.save();

  // Close the rank gap so the remaining images stay contiguous
  await compactEventGalleryImageRanks();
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

async function deleteEventBookingById(id: string) {
  const booking = await getEventBookingById(id);
  if (!booking) {
    throw new ApiError(httpStatus.NOT_FOUND, "No booking found");
  }
  booking.isDeleted = true;
  booking.deletedAt = new Date();
  await booking.save();
  return booking;
}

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

async function createCustomPriceCheckoutSession(
  appName: string,
  eventSlug: string,
  amount: number,
  currency: string,
  ticketVariant: string,
  donor?: { name?: string; email?: string; phone?: string }
) {
  const eventDoc = await getEventBySlug(eventSlug);

  if (!eventDoc) {
    throw new ApiError(
      httpStatus.NOT_FOUND,
      "No event found with the provided slug"
    );
  }

  const ticket = eventDoc.tickets.find((t) => t.variant === ticketVariant);
  if (!ticket) {
    throw new ApiError(
      httpStatus.NOT_FOUND,
      `Ticket variant "${ticketVariant}" not found`
    );
  }

  if (ticket.isLimited && ticket.sold >= ticket.total) {
    throw new ApiError(
      httpStatus.BAD_REQUEST,
      `${ticketVariant} tickets are sold out`
    );
  }

  const lineItems: Array<Stripe.Checkout.SessionCreateParams.LineItem> = [
    {
      price_data: {
        currency: currency.toLowerCase(),
        product_data: {
          name: `${ticketVariant} Ticket`,
          description: `Custom price booking for "${eventDoc.title}"`,
        },
        unit_amount: Math.floor(amount * 100),
      },
      quantity: 1,
    },
  ];

  const metadata: Record<string, string> = {
    action: StripePaymentActionEnum.CUSTOM_PRICE_TICKET,
    eventSlug,
    eventId: eventDoc.id,
    amount: amount.toString(),
    currency,
    ticketVariant,
  };

  if (donor?.email) metadata.donorEmail = donor.email;
  if (donor?.name) metadata.donorName = donor.name;
  if (donor?.phone) metadata.donorPhone = donor.phone;

  const session = await stripeService.createCheckoutSession(
    appName,
    lineItems,
    metadata,
    `${config.serverDomain}/v1/events/public/callback/success?session_id={CHECKOUT_SESSION_ID}`,
    `${config.serverDomain}/v1/events/public/callback/cancel?session_id={CHECKOUT_SESSION_ID}`,
    donor?.email ?? undefined
  );

  return { url: session.url };
}

async function createCustomPriceBooking(
  paymentIntent: Stripe.PaymentIntent,
  checkoutSession: Stripe.Checkout.Session
) {
  const existingBooking = await eventBookingModel.findOne({
    sessionId: checkoutSession.id,
  });
  if (existingBooking) {
    const eventDoc = await getEventById(existingBooking.eventId.toString());
    return {
      eventDoc: eventDoc!,
      eventBookingDoc: existingBooking,
      created: false,
    };
  }

  const metadata = checkoutSession.metadata || {};
  const eventSlug = metadata.eventSlug;
  const amount = parseFloat(metadata.amount || "0");
  const currency = metadata.currency || "AUD";
  const ticketVariant = metadata.ticketVariant;

  const eventDoc = await getEventBySlug(eventSlug);

  if (!eventDoc) {
    throw new ApiError(httpStatus.NOT_FOUND, "Event not found");
  }

  const ticket = eventDoc.tickets.find((t) => t.variant === ticketVariant);
  if (!ticket) {
    throw new ApiError(
      httpStatus.NOT_FOUND,
      `Ticket variant "${ticketVariant}" not found`
    );
  }

  if (ticket.isLimited && ticket.sold + 1 > ticket.total) {
    throw new ApiError(httpStatus.FORBIDDEN, "Not enough tickets available");
  }

  const customerDetails = checkoutSession.customer_details;

  const mongoClientSession = await mongoose.startSession();
  mongoClientSession.startTransaction();

  try {
    const uniqueId = "TKT_" + crypto.randomUUID().replace(/-/g, "").trim();
    const refNum = await getEventBookingRef();
    const amountBreakdown = calculateEventNetAmount(
      amount,
      eventDoc.platformFeePercent
    );

    const ticketPayload = {
      id: uniqueId,
      variant: ticketVariant,
      price: amount,
      status: EventBookingTicketStatusEnum.VALID,
    };

    const eventBookingPayload = {
      referenceNumber: refNum,
      eventId: eventDoc.id,
      customer: {
        name: customerDetails?.name || metadata.donorName || "",
        email: customerDetails?.email || metadata.donorEmail || "",
        phone: customerDetails?.phone || metadata.donorPhone || "",
      },
      currency: currency.toUpperCase(),
      totalAmount: amount,
      totalBookingFee: 0,
      ...amountBreakdown,
      tickets: [ticketPayload],
      payment: {
        method: "CARD",
        status: EventBookingPaymentStatusEnum.PAID,
      },
      sessionId: checkoutSession.id,
      paymentIntentId: paymentIntent.id,
      expiredAt: new Date(
        eventDoc.schedule.occurrences[eventDoc.schedule.occurrences.length - 1]
          ?.end
      ).toISOString(),
      userId: null,
      isAdminBooking: false,
    };

    const eventBookingDocs = await eventBookingModel.create(
      [eventBookingPayload],
      {
        session: mongoClientSession,
      }
    );
    const eventBookingDoc = eventBookingDocs[0];

    if (ticket.isLimited) {
      await updateEventTicketSales(eventBookingDoc, mongoClientSession);
    }

    await mongoClientSession.commitTransaction();
    return { eventDoc, eventBookingDoc, created: true };
  } catch (error) {
    await mongoClientSession.abortTransaction();
    if (isDuplicateKeyError(error)) {
      const existingBooking = await eventBookingModel.findOne({
        $or: [
          { sessionId: checkoutSession.id },
          { paymentIntentId: paymentIntent.id },
        ],
      });
      if (existingBooking) {
        const existingEvent = await getEventById(
          existingBooking.eventId.toString()
        );
        if (existingEvent) {
          return {
            eventDoc: existingEvent,
            eventBookingDoc: existingBooking,
            created: false,
          };
        }
      }
    }
    throw error;
  } finally {
    mongoClientSession.endSession();
  }
}

async function createContactMessage(
  payload: eventValidation.CreateContactMessageRequest["body"]
) {
  const resolvedPayload: Record<string, any> = { ...payload };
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
  filter: Record<string, any> = {},
  options: Record<string, any> = {}
) {
  filter.isDeleted = { $ne: true };
  return await eventContactMessageModel.paginate(filter, options);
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
  getEventBookingRef,
  updateEventTicketSales,
  buyEventTickets,
  reserveFreeEvent,
  createEventBookingByAdmin,
  inviteGuestToEvent,
  queryEventBookings,
  getEventBookingChargeStats,
  countEventBookingTickets,
  countEventBookingPayments,
  getEventBookingById,
  getPublicTicketByBookingId,
  changeEventBookingPaymentById,
  updateEventBookingPaymentStatusByPaymentIntentId,
  updateEventBookingRefund,
  updateEventBookingDispute,
  changeEventTicketStatusById,
  verifyEventTicketById,
  assignUserToEvent,
  inviteUserToEvent,
  removeUserFromEvent,
  getEventManagementUsers,
  getEventAccess,
  addEventGalleryImage,
  queryEventGalleryImages,
  getPublicEventGalleryImages,
  updateEventGalleryImageById,
  reorderEventGalleryImageById,
  reorderEventGalleryImages,
  deleteEventGalleryImageById,
  createCustomPriceCheckoutSession,
  createCustomPriceBooking,
  createContactMessage,
  getContactMessages,
  deleteEventById,
  deleteEventBookingById,
  deleteEventContactMessageById,
};
