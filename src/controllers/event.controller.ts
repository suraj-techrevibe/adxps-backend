import Stripe from "stripe";
import express from "express";
import { isBefore } from "date-fns";
import httpStatus from "http-status";

import {
  EventStatusEnum,
  PaymentActionEnum,
  EventBookingTicketStatusEnum,
} from "../lib/enums";
import { logger } from "../utils/logger";
import { HydratedUser } from "../models";
import { config } from "../constants/config";
import { ApiError } from "../utils/apiError";
import { eventValidation } from "../validations";
import { catchAsync } from "../utils/catchAsync";
import { filterObject } from "../utils/filterObject";
import { eventService, stripeService } from "../services";

const createEvent = catchAsync(
  async (req: express.Request, res: express.Response) => {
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
      "status",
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

    const filterQueries =
      andQueries.length > 1 ? { $and: andQueries } : andQueries[0];

    const result = await eventService.queryEvents(filterQueries, options);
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

const featureEventById = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const eventDoc = await eventService.featureEventById(
      req.params.eventId,
      req.body
    );

    if (!eventDoc) {
      throw new ApiError(httpStatus.NOT_FOUND, "No event found");
    }

    res.status(httpStatus.OK).send(eventDoc);
  }
);

const getPublicEvents = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const filters = filterObject(req.query, [
      "keywords",
      "location",
      "category",
      "date",
      "isFeatured",
    ]);
    const options = filterObject(req.query, ["sortBy", "limit", "page"]);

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

    if (filters.date) {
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

    if (typeof filters.isFeatured === "boolean") {
      andQueries.push({ isFeatured: filters.isFeatured });
    }

    const filterQueries =
      andQueries.length > 1 ? { $and: andQueries } : andQueries[0];

    const result = await eventService.queryEvents(filterQueries, options);
    res.status(httpStatus.OK).send(result);
  }
);

const getPublicEventBySlug = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const eventDoc = await eventService.getEventBySlug(req.params.eventSlug);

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
    const eventDoc = await eventService.getEventBySlug(req.params.eventSlug);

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

    const lineItems: Array<Stripe.Checkout.SessionCreateParams.LineItem> = [];
    let totalBookingFee = 0;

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
          unit_amount: Math.floor(ticket.price * 100),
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
      action: PaymentActionEnum.BUY_EVENT_TICKET,
    };

    const session = await stripeService.createCheckoutSession(
      lineItems,
      metadata,
      `${config.clientDomains.event}/checkout/success`,
      `${config.clientDomains.event}/checkout/cancel`
    );

    res.status(httpStatus.OK).send({ url: session.url });
  }
);

const reserveFreeEvent = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const eventDoc = await eventService.getEventBySlug(req.params.eventSlug);

    if (!eventDoc) {
      throw new ApiError(
        httpStatus.NOT_FOUND,
        "No event found with the provided slug"
      );
    }

    if (eventDoc.status !== EventStatusEnum.PUBLISHED) {
      throw new ApiError(httpStatus.FORBIDDEN, "Event is not published");
    }

    if (!eventDoc.isFree) {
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
      req.body.customer
    );

    res.status(httpStatus.CREATED).send(eventBookingDoc);
  }
);

const createEventBookingByAdmin = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const eventDoc = await eventService.getEventById(req.params.eventId);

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

    for (const item of req.body.tickets) {
      const ticket = eventDoc.tickets.find((t) => t.variant === item.variant);

      if (!ticket) {
        logger.error(`Ticket Variant "${item.variant}" not found`);
        throw new ApiError(httpStatus.NOT_FOUND, "Ticket variant not found");
      }

      if (ticket.sold + item.quantity > ticket.total) {
        logger.error(`Not enough tickets available for ${item.variant}`);
        throw new Error("Not enough tickets available");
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

    const eventBookingInfo = await eventService.createEventBookingByAdmin(
      eventDoc,
      ticketPayloads,
      req.body.customer,
      req.body.paymentMethod,
      (req.user as HydratedUser)?.id
    );
    await eventService.updateEventTicketSales(eventBookingInfo);

    res.status(httpStatus.CREATED).send(eventBookingInfo);
  }
);

const getEventBookings = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const filters = filterObject(req.query, ["referenceNumber", "eventId"]);
    const options = filterObject(req.query, ["sortBy", "limit", "page"]);

    if (filters.referenceNumber) {
      filters.referenceNumber = {
        $regex: `^${filters.referenceNumber}`,
        $options: "i",
      };
    }

    options.populate = "createdBy";

    const result = await eventService.queryEventBookings(filters, options);
    res.status(httpStatus.OK).send(result);
  }
);

const getEventBookingById = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const eventBookingDoc = await eventService.getEventBookingById(
      req.params.eventBookingId
    );

    if (!eventBookingDoc) {
      throw new ApiError(httpStatus.NOT_FOUND, "No event booking found");
    }

    res.status(httpStatus.OK).send(eventBookingDoc);
  }
);

const changeEventBookingPaymentById = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const eventBookingDoc = await eventService.changeEventBookingPaymentById(
      req.params.eventBookingId,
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
      req.params.eventTicketId,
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
    // const eventBookingDoc =
    //   await eventService.verifyEventTicketByToken(req.body.ticketToken);
    res.status(httpStatus.OK).send(eventBookingDoc);
  }
);

export {
  createEvent,
  getEvents,
  getEventById,
  updateEventById,
  changeEventStatusById,
  featureEventById,
  getPublicEvents,
  getPublicEventBySlug,
  checkoutEventTickets,
  reserveFreeEvent,
  createEventBookingByAdmin,
  getEventBookings,
  getEventBookingById,
  changeEventBookingPaymentById,
  changeEventTicketStatusById,
  verifyEventTicketById,
};
