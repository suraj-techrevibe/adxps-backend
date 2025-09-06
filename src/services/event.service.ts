import Stripe from "stripe";
import httpStatus from "http-status";

import {
  eventBookingModel,
  eventModel,
  HydratedEvent,
  HydratedEventBooking,
} from "../models";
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
    payload.refundPolicy = null;
    payload.isTransferable = null;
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
    payload.refundPolicy = null;
    payload.isTransferable = null;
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
  quantity: number
) {
  const event = await eventModel.findOneAndUpdate(
    {
      _id: eventId,
      tickets: {
        $elemMatch: {
          variant: ticketVariant,
          sold: { $lte: quantity },
        },
      },
    },
    {
      $inc: { "tickets.$.sold": quantity },
    },
    { new: true }
  );

  if (!event) {
    throw new ApiError(
      httpStatus.NOT_FOUND,
      "Event or ticket variant not found, or exceeding available tickets"
    );
  }

  return event;
}

async function updateMultipleEventTicketSales(
  eventBookingInfo: HydratedEventBooking
) {
  const eventTicketMap = new Map<
    string,
    { eventId: string; variant: string; quantity: number }
  >();

  for (const ticket of eventBookingInfo.tickets) {
    const key = ticket.id;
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
  session: Stripe.Checkout.Session,
  eventInfo: HydratedEvent
) {
  const ticketPayloads: EventBookingCreatePayload["tickets"] = [];

  for (const item of session.line_items?.data ?? []) {
    const quantity = item.quantity ?? 1;

    for (let i = 0; i < quantity; i++) {
      const uniqueId = "TKT_" + crypto.randomUUID().replace(/-/g, "").trim();
      ticketPayloads.push({
        id: uniqueId,
        variant: item.description ? item.description.split("-")[0].trim() : "",
        price: item.price?.unit_amount ? item.price.unit_amount / 100 : 0,
        status: EventBookingTicketStatusEnum.VALID,
      });
    }
  }

  const refNum = await getEventBookingRef();

  const payload: EventBookingCreatePayload = {
    referenceNumber: refNum,
    eventId: eventInfo.id,
    customer: {
      name: session.customer_details?.name ?? "",
      email: session.customer_details?.email ?? "",
      phone: session.customer_details?.phone ?? "",
    },
    currency: paymentIntent.currency.toUpperCase(),
    totalAmount: paymentIntent.amount / 100,
    tickets: ticketPayloads,
    payment: {
      method: paymentIntent.payment_method_types[0],
      status: PaymentStatusEnum.PAID,
    },
    paymentIntentId: paymentIntent.id,
    stripeSessionId: session.id,
    expiredAt: new Date(eventInfo.schedule.end).toISOString(),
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
};
