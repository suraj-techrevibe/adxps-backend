import Stripe from "stripe";
import httpStatus from "http-status";

import {
  eventBookingModel,
  eventModel,
  HydratedEvent,
  HydratedEventBooking,
} from "../models";
import { logger } from "../utils/logger";
import { ApiError } from "../utils/apiError";
import { eventValidation } from "../validations";
import { EventBookingCreatePayload } from "../lib/types";
import { EventBookingTicketStatusEnum, PaymentStatusEnum } from "../lib/enums";

async function createEvent(
  payload: eventValidation.CreateEventRequest["body"]
) {
  if (payload.isFree) {
    payload.currency = null;
    payload.tickets = [];
    payload.refundDealine = null;
    payload.isTransferable = null;
  }

  if (!payload.isExternalEvent) {
    payload.redirectLink = null;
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
    payload.refundDealine = null;
    payload.isTransferable = null;
  } else {
    if (payload.tickets) {
      payload.tickets = payload.tickets.map((ticket) => {
        const existing = eventDoc.tickets.find(
          (t) => t.variant === ticket.variant
        );

        return {
          ...ticket,
          sold: existing?.sold ?? 0,
        };
      });
    }
  }

  if (!payload.isExternalEvent) {
    payload.redirectLink = null;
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

async function updateEventTicketSales(
  eventId: string,
  ticketVariant: string,
  ticketQuantity: number
) {
  const eventInfo = await eventModel.findOneAndUpdate(
    {
      _id: eventId,
      "tickets.variant": ticketVariant,
    },
    {
      $inc: { "tickets.$.sold": ticketQuantity },
    },
    { new: true }
  );

  if (!eventInfo) {
    logger.error(`Failed to update ticket sales for ${ticketVariant}`);
    throw new ApiError(httpStatus.NOT_FOUND, "Failed to update ticket sales");
  }

  return eventInfo;
}

async function updateMultipleEventTicketSales(
  eventBookingInfo: HydratedEventBooking
) {
  const eventTicketMap = new Map<
    string,
    { eventId: string; variant: string; quantity: number }
  >();

  for (const ticket of eventBookingInfo.tickets) {
    const key = ticket.variant;
    if (!eventTicketMap.has(key)) {
      eventTicketMap.set(key, {
        eventId: eventBookingInfo.eventId.toString(),
        variant: ticket.variant,
        quantity: 0,
      });
    }
    eventTicketMap.get(key)!.quantity += 1;
  }

  const eventTickets = Array.from(eventTicketMap.values());

  await Promise.all(
    eventTickets.map((item) =>
      updateEventTicketSales(item.eventId, item.variant, item.quantity)
    )
  );
}

async function getEventBookingRef(): Promise<string> {
  const MAX_ATTEMPTS = 10;

  for (let attempts = 0; attempts < MAX_ATTEMPTS; attempts++) {
    const ref = Math.floor(100000 + Math.random() * 900000).toString();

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

async function createEventBooking(
  paymentIntent: Stripe.PaymentIntent,
  checkoutSession: Stripe.Checkout.Session,
  eventInfo: HydratedEvent
) {
  let totalBookingFee = 0;
  const ticketPayloads: EventBookingCreatePayload["tickets"] = [];

  for (const item of checkoutSession.line_items?.data ?? []) {
    const quantity = item.quantity;
    const variant = item.description
      ? item.description.split("-")[0].trim()
      : "";
    const unitAmount = item.price?.unit_amount;

    if (!quantity) {
      logger.error(`Ticket quantity of "${variant}" is missing from lineItems`);
      throw new ApiError(
        httpStatus.BAD_REQUEST,
        "Ticket quantity is missing from lineItems"
      );
    }

    if (!Number.isInteger(quantity) || quantity <= 0) {
      logger.error(`Ticket quantity of "${variant}" is invalid from lineItems`);
      throw new ApiError(
        httpStatus.BAD_REQUEST,
        "Ticket quantity is invalid from lineItems"
      );
    }

    if (variant.length === 0) {
      logger.error(`Ticket variant "${variant}" is missing from lineItems`);
      throw new ApiError(
        httpStatus.BAD_REQUEST,
        "Ticket variant is missing from lineItems"
      );
    }

    if (!unitAmount) {
      logger.error(
        `Ticket unit amount of "${variant}" is missing from lineItems`
      );
      throw new ApiError(
        httpStatus.BAD_REQUEST,
        "Ticket unit amount is missing from lineItems"
      );
    }

    if (variant.toLowerCase().includes("booking fee")) {
      totalBookingFee = unitAmount;
      continue;
    }

    const ticket = eventInfo.tickets.find((t) => t.variant === variant);

    if (!ticket) {
      logger.error(`Ticket Variant "${variant}" not found`);
      throw new ApiError(httpStatus.NOT_FOUND, "Ticket variant not found");
    }

    if (ticket.sold + quantity > ticket.total) {
      logger.error(`Not enough tickets available for ${variant}`);
      throw new Error("Not enough tickets available");
    }

    for (let i = 0; i < quantity; i++) {
      const uniqueId = "TKT_" + crypto.randomUUID().replace(/-/g, "").trim();
      ticketPayloads.push({
        id: uniqueId,
        variant,
        price: unitAmount / 100,
        status: EventBookingTicketStatusEnum.VALID,
      });
    }
  }

  const refNum = await getEventBookingRef();

  const expiredAt =
    eventInfo.schedule.occurrences.length > 0
      ? new Date(
          eventInfo.schedule.occurrences[
            eventInfo.schedule.occurrences.length - 1
          ]?.end
        )
      : new Date();

  const payload: EventBookingCreatePayload = {
    referenceNumber: refNum,
    eventId: eventInfo.id,
    customer: {
      name: checkoutSession.customer_details?.name ?? "",
      email: checkoutSession.customer_details?.email ?? "",
      phone: checkoutSession.customer_details?.phone ?? "",
    },
    currency: paymentIntent.currency.toUpperCase(),
    totalAmount: paymentIntent.amount / 100,
    totalBookingFee: totalBookingFee / 100,
    tickets: ticketPayloads,
    payment: {
      method: paymentIntent.payment_method_types[0],
      status: PaymentStatusEnum.PAID,
    },
    paymentIntentId: paymentIntent.id,
    sessionId: checkoutSession.id,
    expiredAt: expiredAt.toISOString(),
  };

  return await eventBookingModel.create(payload);
}

async function queryEventBookings(
  filter: Record<string, any> = {},
  options: Record<string, any> = {}
) {
  return await eventBookingModel.paginate(filter, options);
}

async function getEventBookingById(id: string) {
  return await eventBookingModel.findById(id);
}

async function changeEventTicketStatusById(
  id: string,
  payload: eventValidation.ChangeEventTicketStatusByIdRequest["body"]
) {
  return await eventBookingModel.findOneAndUpdate(
    { "tickets.id": id },
    { $set: { "tickets.$.status": payload.status } },
    { new: true }
  );
}

export {
  createEvent,
  queryEvents,
  getEventBySlug,
  getEventById,
  updateEventById,
  changeEventStatusById,
  updateEventTicketSales,
  updateMultipleEventTicketSales,
  createEventBooking,
  queryEventBookings,
  getEventBookingById,
  changeEventTicketStatusById,
};
