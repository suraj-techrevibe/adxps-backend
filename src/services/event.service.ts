import Stripe from "stripe";
import { isBefore } from "date-fns";
import httpStatus from "http-status";
import { customAlphabet } from "nanoid";

import {
  eventBookingModel,
  eventModel,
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
  PaymentStatusEnum,
} from "../lib/enums";
import { logger } from "../utils/logger";
import { ApiError } from "../utils/apiError";
import { eventValidation } from "../validations";

async function createEvent(
  payload: eventValidation.CreateEventRequest["body"]
) {
  if (payload.isFree) {
    payload.currency = null;
    payload.tickets = [];
    payload.refundPolicy = null;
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
    payload.refundPolicy = null;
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
  const formattedPayload: any = { ...payload };

  if (payload.status !== EventStatusEnum.PUBLISHED) {
    formattedPayload.isFeatured = false;
  }

  return await eventModel.findByIdAndUpdate(id, formattedPayload, {
    new: true,
  });
}

async function featureEventById(
  id: string,
  payload: eventValidation.FeatureEventByIdRequest["body"]
) {
  return await eventModel.findByIdAndUpdate(id, payload, {
    new: true,
  });
}

async function updateEventTicketSales(eventBookingInfo: HydratedEventBooking) {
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
        filter: { _id: eventBookingInfo.eventId, "tickets.variant": variant },
        update: { $inc: { "tickets.$.sold": quantity } },
      },
    })
  );

  const result = await eventModel.bulkWrite(bulkOperations);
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

async function createEventBooking(
  paymentIntent: Stripe.PaymentIntent,
  checkoutSession: Stripe.Checkout.Session,
  eventDoc: HydratedEvent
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

    const ticket = eventDoc.tickets.find((t) => t.variant === variant);

    if (!ticket) {
      logger.error(`Ticket Variant "${variant}" not found`);
      throw new ApiError(httpStatus.NOT_FOUND, "Ticket variant not found");
    }

    if (ticket.sold + quantity > ticket.total) {
      logger.error(`Not enough tickets available for ${variant}`);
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
    totalBookingFee: totalBookingFee / 100,
    tickets: ticketPayloads,
    payment: {
      method: paymentIntent.payment_method_types[0].toUpperCase(),
      status: PaymentStatusEnum.PAID,
    },
    paymentIntentId: paymentIntent.id,
    sessionId: checkoutSession.id,
    expiredAt: new Date(
      eventDoc.schedule.occurrences[
        eventDoc.schedule.occurrences.length - 1
      ]?.end
    ).toISOString(),
  };

  return await eventBookingModel.create(payload);
}

async function createEventBookingByAdmin(
  eventDoc: HydratedEvent,
  tickets: EventBookingCreatePayload["tickets"],
  customer: EventBookingCreatePayload["customer"],
  paymentMethod: string,
  adminId: string
) {
  const refNum = await getEventBookingRef();

  const payload: EventBookingByAdminCreatePayload = {
    referenceNumber: refNum,
    eventId: eventDoc.id,
    customer,
    currency: eventDoc.currency ?? "",
    totalAmount: tickets.reduce((sum, t) => sum + t.price, 0),
    tickets,
    payment: {
      method: paymentMethod,
      status: PaymentStatusEnum.PENDING,
    },
    expiredAt: new Date(
      eventDoc.schedule.occurrences[
        eventDoc.schedule.occurrences.length - 1
      ]?.end
    ).toISOString(),
    createdBy: adminId,
  };

  return await eventBookingModel.create(payload);
}

async function reserveFreeEvent(
  eventDoc: HydratedEvent,
  customer: EventBookingCreatePayload["customer"]
) {
  const refNum = await getEventBookingRef();

  const payload: FreeEventBookingCreatePayload = {
    referenceNumber: refNum,
    eventId: eventDoc.id,
    customer,
    payment: {
      method: "FREE",
      status: PaymentStatusEnum.PAID,
    },
    expiredAt: new Date(
      eventDoc.schedule.occurrences[
        eventDoc.schedule.occurrences.length - 1
      ]?.end
    ).toISOString(),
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
  return await eventBookingModel.findById(id).populate("createdBy");
}

async function changeEventBookingPaymentById(
  id: string,
  payload: eventValidation.ChangeEventBookingPaymentByIdRequest["body"]
) {
  const updateFields: Record<string, any> = {};

  if (payload.status) {
    updateFields["payment.status"] = payload.status;
  }
  if (payload.method) {
    updateFields["payment.method"] = payload.method;
  }

  if (Object.keys(updateFields).length === 0) {
    throw new ApiError(
      httpStatus.BAD_REQUEST,
      "No payment fields provided to update"
    );
  }

  return await eventBookingModel
    .findByIdAndUpdate(
      id,
      {
        $set: updateFields,
      },
      { new: true }
    )
    .populate("createdBy");
}

async function changeEventTicketStatusById(
  id: string,
  payload: eventValidation.ChangeEventTicketStatusByIdRequest["body"]
) {
  return await eventBookingModel
    .findOneAndUpdate(
      { "tickets.id": id },
      { $set: { "tickets.$.status": payload.status } },
      { new: true }
    )
    .populate("createdBy");
}

async function verifyEventTicketById(id: string) {
  const eventBookingDoc = await eventBookingModel
    .findOne({ "tickets.id": id })
    .populate("createdBy");

  if (!eventBookingDoc) {
    throw new ApiError(httpStatus.NOT_FOUND, "No event ticket found");
  }

  const ticket = eventBookingDoc.tickets.find((t) => t.id === id);

  if (!ticket) {
    throw new ApiError(httpStatus.NOT_FOUND, "No event ticket found");
  }

  if (ticket.status !== "VALID") {
    throw new ApiError(
      httpStatus.NOT_FOUND,
      "Event ticket already used or invalid"
    );
  }

  if (isBefore(eventBookingDoc.expiredAt, new Date())) {
    throw new ApiError(httpStatus.NOT_FOUND, "Event ticket expired");
  }

  ticket.status = EventBookingTicketStatusEnum.CHECKED_IN;
  await eventBookingDoc.save();
  return eventBookingDoc;
}

// async function verifyEventTicketByToken(token: string) {
//   const tokenPayload = await tokenService.decodeToken(
//     token,
//     config.jwt.secrets.eventTicket
//   );

//   const eventBookingDoc = await eventBookingModel
//     .findOne({ "tickets.id": tokenPayload.sub })
//     .populate("createdBy");

//   if (!eventBookingDoc) {
//     throw new ApiError(
//       httpStatus.NOT_FOUND,
//       "No associated event booking found"
//     );
//   }

//   const ticket = eventBookingDoc.tickets.find((t) => t.id === tokenPayload.sub);

//   if (!ticket) {
//     throw new ApiError(httpStatus.NOT_FOUND, "No event ticket found");
//   }

//   if (ticket.status !== "VALID") {
//     throw new ApiError(
//       httpStatus.NOT_FOUND,
//       "Event ticket already used or invalid"
//     );
//   }

//   ticket.status = EventBookingTicketStatusEnum.CHECKED_IN;
//   await eventBookingDoc.save();
//   return eventBookingDoc;
// }

export {
  createEvent,
  queryEvents,
  getEventBySlug,
  getEventById,
  updateEventById,
  changeEventStatusById,
  featureEventById,
  updateEventTicketSales,
  createEventBooking,
  reserveFreeEvent,
  createEventBookingByAdmin,
  queryEventBookings,
  getEventBookingById,
  changeEventBookingPaymentById,
  changeEventTicketStatusById,
  verifyEventTicketById,
};
