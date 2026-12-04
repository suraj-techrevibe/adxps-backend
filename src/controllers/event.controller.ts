import Stripe from "stripe";
import express from "express";
import { isBefore } from "date-fns";
import httpStatus from "http-status";

import { HydratedUser } from "../models";
import { config } from "../constants/config";
import { ApiError } from "../utils/apiError";
import { eventValidation } from "../validations";
import { catchAsync } from "../utils/catchAsync";
import { filterObject } from "../utils/filterObject";
import {
  canAccessClientRecord,
  clientScopeFilter,
  isClientScoped,
} from "../utils/clientScope";
import {
  EventStatusEnum,
  StripePaymentActionEnum,
  UserRoleEnum,
} from "../lib/enums";
import { eventModel } from "../models/event.model";
import { dispatchDomainEmail } from "../queues/queues";
import {
  eventPromotionService,
  eventService,
  stripeService,
} from "../services";
import { decodeToken } from "../services/token.service";
import * as qrService from "../services/qr.service";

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

    const andQueries: any[] = [];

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
      (req as any).eventAccessibleIds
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

const getPublicTicket = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const payload = await decodeToken(
      req.params.ticketToken as string,
      config.jwt.secrets.eventTicket
    );
    const bookingId = typeof payload === "string" ? payload : payload.sub;
    if (!bookingId)
      throw new ApiError(httpStatus.UNAUTHORIZED, "Invalid ticket link");

    const ticketData = await eventService.getPublicTicketByBookingId(bookingId);
    if (!ticketData)
      throw new ApiError(httpStatus.NOT_FOUND, "Ticket not found");

    const { booking, event } = ticketData;
    const tickets = await Promise.all(
      booking.tickets.map(async (ticket) => ({
        id: ticket.id,
        variant: ticket.variant,
        price: ticket.price,
        status: ticket.status,
        qrUrl: await qrService.getQrUrlFromCloud(ticket.id),
      }))
    );

    res.status(httpStatus.OK).send({
      booking: {
        id: booking.id,
        referenceNumber: booking.referenceNumber,
        customerName: booking.customer.name,
        currency: booking.currency,
        totalAmount: booking.totalAmount,
        tickets,
      },
      event: {
        title: event.title,
        cover: event.cover,
        venue: event.venue,
        schedule: event.schedule,
        organizer: event.organizer,
      },
    });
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

    const andQueries: any[] = [{ status: EventStatusEnum.PUBLISHED }];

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

const checkoutEventTickets = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const tickets: eventValidation.CheckoutEventTicketsRequest["body"]["tickets"] =
      req.body.tickets;
    const promoCode = req.body.promoCode as string | undefined;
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

    const customer = req.user as HydratedUser | null;
    const promotion = promoCode
      ? await eventPromotionService.calculatePromotion(
          eventDoc.id.toString(),
          promoCode,
          tickets,
          customer?.id
        )
      : null;
    const lineItems: Array<Stripe.Checkout.SessionCreateParams.LineItem> = [];
    let totalBookingFee = 0;
    let allocatedDiscount = 0;

    for (const item of tickets) {
      const ticket = eventDoc.tickets.find((t) => t.variant === item.variant);

      if (!ticket) {
        throw new ApiError(
          httpStatus.BAD_REQUEST,
          `Ticket variant not found: ${item.variant}`
        );
      }

      if (ticket.total - ticket.sold < item.quantity) {
        throw new ApiError(
          httpStatus.BAD_REQUEST,
          `Not enough tickets available for ${item.variant}`
        );
      }

      totalBookingFee += ticket.bookingFee * item.quantity;

      const ticketSubtotal = ticket.price * item.quantity;
      const eligible =
        !promotion ||
        !promotion.promotion.eligibleTicketVariants.length ||
        promotion.promotion.eligibleTicketVariants.includes(ticket.variant);
      const itemDiscount =
        promotion && eligible && promotion.eligibleSubtotal > 0
          ? (ticketSubtotal / promotion.eligibleSubtotal) *
            promotion.discountAmount
          : 0;
      const unitPrice = Math.max(
        0,
        Math.round(((ticketSubtotal - itemDiscount) / item.quantity) * 100) /
          100
      );
      allocatedDiscount += itemDiscount;

      lineItems.push({
        price_data: {
          currency: eventDoc.currency.toLowerCase(),
          product_data: {
            name: ticket.variant,
            description: `${ticket.variant} ticket for "${eventDoc.title}"`,
            metadata: {
              ticketVariant: ticket.variant,
            },
          },
          unit_amount: Math.floor(unitPrice * 100),
        },
        quantity: item.quantity,
      });
    }

    lineItems.push({
      price_data: {
        currency: eventDoc.currency.toLowerCase(),
        product_data: {
          name: "Booking Fee (10% GST Included)",
          description:
            "Booking fee with 10% GST for processing this transaction",
        },
        unit_amount: Math.floor(
          (totalBookingFee + 0.1 * totalBookingFee) * 100
        ),
      },
      quantity: 1,
    });

    const metadata: Record<string, string> = {
      eventId: eventDoc.id.toString(),
      action: StripePaymentActionEnum.BUY_EVENT_TICKET,
    };

    if (customer) {
      metadata.userId = customer.id;
    }
    if (promotion) {
      metadata.promotionId = promotion.promotion.id.toString();
      metadata.promotionCode = promotion.promotion.code;
      metadata.subtotalAmount = promotion.subtotal.toString();
      metadata.discountAmount = promotion.discountAmount.toString();
      metadata.allocatedDiscount = allocatedDiscount.toString();
    }

    const session = await stripeService.createCheckoutSession(
      "event",
      lineItems,
      metadata,
      `${config.clientDomains.event}/checkout/success`,
      `${config.clientDomains.event}/checkout/cancel`,
      customer?.email ?? undefined
    );

    res.status(httpStatus.OK).send({ url: session.url });
  }
);

const reserveFreeEvent = catchAsync(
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

    const ticket = eventDoc.tickets.find(
      (t) => t.variant === req.body.ticketVariant
    );
    if (!eventDoc.isFree && (!ticket || ticket.price !== 0)) {
      throw new ApiError(httpStatus.FORBIDDEN, "Event is not free");
    }

    if (eventDoc.isExternalEvent) {
      throw new ApiError(httpStatus.FORBIDDEN, "Event is external");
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

    const eventBookingDoc = await eventService.reserveFreeEvent(
      eventDoc,
      req.body,
      (req.user as HydratedUser | null)?.id ?? null
    );
    dispatchDomainEmail("event-booking-confirmation", {
      eventDoc,
      eventBookingDoc,
    });

    res.status(httpStatus.CREATED).send(eventBookingDoc);
  }
);

const createEventBookingByAdmin = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const eventBookingInfo = await eventService.createEventBookingByAdmin(
      req.params.eventId as string as string,
      (req.user as HydratedUser)?.id,
      req.body
    );

    res.status(httpStatus.CREATED).send(eventBookingInfo);
  }
);

const inviteGuestToEvent = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const eventBookingInfo = await eventService.inviteGuestToEvent(
      req.params.eventId as string,
      (req.user as HydratedUser)?.id,
      req.body
    );

    res.status(httpStatus.CREATED).send(eventBookingInfo);
  }
);

const getEventBookings = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const filters = filterObject(req.query, [
      "keywords",
      "eventId",
      "ticketVariant",
      "fiscalYear",
      "isFree",
      "paymentStatus",
      "ticketStatus",
    ]);
    const options = filterObject(req.query, ["sortBy", "limit", "page"]);

    const andQueries: any[] = [];

    if (filters.keywords) {
      andQueries.push({
        $or: [
          { referenceNumber: { $regex: filters.keywords, $options: "i" } },
          { "customer.name": { $regex: filters.keywords, $options: "i" } },
          { "customer.email": { $regex: filters.keywords, $options: "i" } },
          { "customer.phone": { $regex: filters.keywords, $options: "i" } },
        ],
      });
    }

    if (filters.eventId) {
      andQueries.push({ eventId: filters.eventId });
    }

    if (filters.ticketVariant) {
      const variants = Array.isArray(filters.ticketVariant)
        ? filters.ticketVariant
        : [filters.ticketVariant];
      andQueries.push({ "tickets.variant": { $in: variants } });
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

    if (filters.isFree !== undefined) {
      const isFreeValues = Array.isArray(filters.isFree)
        ? filters.isFree
        : [filters.isFree];

      const totalAmountQueries = isFreeValues.map((isFree: boolean) => {
        if (isFree) {
          return { totalAmount: 0 };
        }
        return { totalAmount: { $gt: 0 } };
      });

      if (totalAmountQueries.length === 1) {
        andQueries.push(totalAmountQueries[0]);
      } else {
        andQueries.push({ $or: totalAmountQueries });
      }
    }

    if (filters.paymentStatus) {
      andQueries.push({ "payment.status": filters.paymentStatus });
    }

    if (filters.ticketStatus) {
      andQueries.push({ "tickets.status": filters.ticketStatus });
    }

    const bookingUser = req.user as HydratedUser | undefined;
    if (
      bookingUser &&
      ![
        UserRoleEnum.ADMIN,
        UserRoleEnum.SUPER_ADMIN,
        UserRoleEnum.EVENT_ADMIN,
      ].includes(bookingUser.role as UserRoleEnum)
    ) {
      const organiserEventIds =
        (req as any).eventAccessibleIds ??
        (await eventModel
          .find({
            $or: [
              { createdBy: bookingUser.id },
              { "managementUsers.userId": bookingUser.id },
            ],
          })
          .distinct("_id"));
      andQueries.push({
        eventId: {
          $in: organiserEventIds.map((id: { toString: () => string }) =>
            id.toString()
          ),
        },
      });
    }

    // Agents only ever see bookings made by their own clients.
    const clientScope = await clientScopeFilter(req);
    if (clientScope) {
      andQueries.push(clientScope);
    }

    const filterQueries =
      andQueries.length > 1 ? { $and: andQueries } : andQueries[0];

    options.populate = "userId";

    const [result, ticketStatusCounts, chargeStats, paymentStatusCounts] =
      await Promise.all([
        eventService.queryEventBookings(filterQueries, options),
        eventService.countEventBookingTickets(filterQueries),
        eventService.getEventBookingChargeStats(filterQueries),
        eventService.countEventBookingPayments(filterQueries),
      ]);
    res
      .status(httpStatus.OK)
      .send({
        ...result,
        ticketStatusCounts,
        chargeStats,
        paymentStatusCounts,
      });
  }
);

const getEventBookingById = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const eventBookingDoc = await eventService.getEventBookingById(
      req.params.eventBookingId as string
    );

    if (!eventBookingDoc) {
      throw new ApiError(httpStatus.NOT_FOUND, "No event booking found");
    }

    // Agents may only open bookings belonging to their own clients.
    if (!(await canAccessClientRecord(req, eventBookingDoc.userId))) {
      throw new ApiError(httpStatus.NOT_FOUND, "No event booking found");
    }

    res.status(httpStatus.OK).send(eventBookingDoc);
  }
);

const changeEventBookingPaymentById = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const eventBookingDoc = await eventService.changeEventBookingPaymentById(
      req.params.eventBookingId as string,
      req.body
    );

    if (!eventBookingDoc) {
      throw new ApiError(httpStatus.NOT_FOUND, "No event ticket found");
    }

    res.status(httpStatus.OK).send(eventBookingDoc);
  }
);

const changeEventTicketStatusById = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const eventBookingDoc = await eventService.changeEventTicketStatusById(
      req.params.eventTicketId as string,
      req.body
    );

    if (!eventBookingDoc) {
      throw new ApiError(httpStatus.NOT_FOUND, "No event ticket found");
    }

    res.status(httpStatus.OK).send(eventBookingDoc);
  }
);

const verifyEventTicketById = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const eventBookingDoc = await eventService.verifyEventTicketById(
      req.body.ticketId
    );
    res.status(httpStatus.OK).send(eventBookingDoc);
  }
);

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

const addEventGalleryImage = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const imageDoc = await eventService.addEventGalleryImage(req.body);
    res.status(httpStatus.CREATED).send(imageDoc);
  }
);

const getEventGalleryImages = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const filters = filterObject(req.query, ["isActive"]);
    const options = filterObject(req.query, ["sortBy", "limit", "page"]);
    if (!options.sortBy) {
      options.sortBy = "rank:asc";
    }
    const galleryFilter: Record<string, any> = {};
    if (typeof filters.isActive === "boolean") {
      galleryFilter.isActive = filters.isActive;
    }
    const result = await eventService.queryEventGalleryImages(
      galleryFilter,
      options
    );
    res.status(httpStatus.OK).send(result);
  }
);

const getPublicEventGalleryImages = catchAsync(
  async (_req: express.Request, res: express.Response) => {
    const images = await eventService.getPublicEventGalleryImages();
    res.status(httpStatus.OK).send(images);
  }
);

const updateEventGalleryImageById = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const imageDoc = await eventService.updateEventGalleryImageById(
      req.params.imageId as string,
      req.body
    );
    res.status(httpStatus.OK).send(imageDoc);
  }
);

const reorderEventGalleryImageById = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const imageDoc = await eventService.reorderEventGalleryImageById(
      req.params.imageId as string,
      req.body.rank
    );
    res.status(httpStatus.OK).send(imageDoc);
  }
);

const reorderEventGalleryImages = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const images = await eventService.reorderEventGalleryImages(req.body.ids);
    res.status(httpStatus.OK).send(images);
  }
);

const deleteEventGalleryImageById = catchAsync(
  async (req: express.Request, res: express.Response) => {
    await eventService.deleteEventGalleryImageById(
      req.params.imageId as string
    );
    res.status(httpStatus.NO_CONTENT).send();
  }
);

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

    const andQueries: any[] = [];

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

const createCustomPriceCheckout = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const { amount, currency, donor, ticketVariant } = req.body;
    const eventSlug = req.params.eventSlug as string;

    const eventDoc = await eventService.getEventBySlug(eventSlug);

    if (!eventDoc) {
      throw new ApiError(
        httpStatus.NOT_FOUND,
        "No event found with the provided slug"
      );
    }

    let resolvedCurrency = currency || eventDoc.currency || "AUD";
    if (resolvedCurrency.toUpperCase() === "NPR") {
      resolvedCurrency = "AUD";
    }

    const result = await eventService.createCustomPriceCheckoutSession(
      "event",
      eventSlug,
      amount,
      resolvedCurrency,
      ticketVariant,
      donor
    );

    res.status(httpStatus.OK).send(result);
  }
);

const customPriceCallbackSuccess = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const sessionId = req.query.session_id as string;

    if (!sessionId) {
      return res.redirect(
        `${config.clientDomains.event}/custom-checkout/cancel`
      );
    }

    try {
      const checkoutSession = await stripeService.retrieveCheckoutSessionById(
        "event",
        sessionId
      );

      if (!checkoutSession) {
        return res.redirect(
          `${config.clientDomains.event}/custom-checkout/cancel`
        );
      }

      if (checkoutSession.payment_status === "paid") {
        const paymentIntentId = checkoutSession.payment_intent as string;
        const paymentIntent = await stripeService.retrievePaymentIntent(
          "event",
          paymentIntentId
        );
        const { eventDoc, eventBookingDoc } =
          await eventService.createCustomPriceBooking(
            paymentIntent,
            checkoutSession
          );
        dispatchDomainEmail("event-booking-confirmation", {
          eventDoc,
          eventBookingDoc,
        });
      }

      return res.redirect(
        `${config.clientDomains.event}/custom-checkout/success`
      );
    } catch {
      return res.redirect(
        `${config.clientDomains.event}/custom-checkout/success`
      );
    }
  }
);

const customPriceCallbackCancel = catchAsync(
  async (req: express.Request, res: express.Response) => {
    return res.redirect(`${config.clientDomains.event}/custom-checkout/cancel`);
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

const deleteEventBooking = catchAsync(
  async (req: express.Request, res: express.Response) => {
    await eventService.deleteEventBookingById(
      req.params.eventBookingId as string
    );
    res.status(httpStatus.NO_CONTENT).send();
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
  createEvent,
  getEvents,
  getEventTeams,
  getEventById,
  getPublicTicket,
  updateEventById,
  changeEventStatusById,
  featureEventById,
  getPublicEvents,
  getPublicEventBySlug,
  checkoutEventTickets,
  reserveFreeEvent,
  createEventBookingByAdmin,
  inviteGuestToEvent,
  getEventBookings,
  getEventBookingById,
  changeEventBookingPaymentById,
  changeEventTicketStatusById,
  verifyEventTicketById,
  getEventManagementUsers,
  getEventAccess,
  assignUserToEvent,
  inviteUserToEvent,
  removeUserFromEvent,
  addEventGalleryImage,
  getEventGalleryImages,
  getPublicEventGalleryImages,
  updateEventGalleryImageById,
  reorderEventGalleryImageById,
  reorderEventGalleryImages,
  deleteEventGalleryImageById,
  createContactMessage,
  getContactMessages,
  submitEventForReview,
  approveEvent,
  rejectEvent,
  createCustomPriceCheckout,
  customPriceCallbackSuccess,
  customPriceCallbackCancel,
  deleteEvent,
  deleteEventBooking,
  deleteContactMessage,
};
