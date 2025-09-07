import Stripe from "stripe";
import httpStatus from "http-status";

import { logger } from "../utils/logger";
import { config } from "../constants/config";
import { ApiError } from "../utils/apiError";
import * as eventService from "./event.service";
import * as emailService from "./email.service";
import { PaymentActionEnum } from "../lib/enums";

const stripe = new Stripe(config.stripe.secretKey, {
  apiVersion: "2025-08-27.basil",
});

async function createCheckoutSession(
  lineItems: Array<Stripe.Checkout.SessionCreateParams.LineItem>,
  metadata: Stripe.Metadata,
  successUrl: string,
  cancelUrl: string
) {
  return await stripe.checkout.sessions.create({
    line_items: lineItems,
    metadata,
    mode: "payment",
    payment_method_types: ["card"],
    phone_number_collection: {
      enabled: true,
    },
    // automatic_tax: { enabled: true },
    success_url: successUrl,
    cancel_url: cancelUrl,
  });
}

async function constructWebhookEvent(
  payload: Buffer,
  sig: string | string[] | undefined
) {
  return stripe.webhooks.constructEvent(
    payload,
    sig as string,
    config.stripe.webhookSecret
  );
}

// async function listLineItems(sessionId: string) {
//   return stripe.checkout.sessions.listLineItems(sessionId);
// }

// async function retrievePaymentIntent(
//   paymentIntent: string | Stripe.PaymentIntent
// ) {
//   const paymentIntentId =
//     typeof paymentIntent === "string" ? paymentIntent : paymentIntent.id;

//   return await stripe.paymentIntents.retrieve(paymentIntentId);
// }

async function retrieveCheckoutSessions(paymentIntentId: string) {
  return await stripe.checkout.sessions.list({
    payment_intent: paymentIntentId,
    expand: ["data.line_items"],
  });
}

// async function handleCheckoutSessionCompleted(
//   session: Stripe.Checkout.Session
// ) {
//   const { action } = session.metadata || {};

//   switch (action) {
//     case PaymentActionEnum.BUY_EVENT_TICKET: {
//       if (!session.payment_intent) {
//         break;
//       }

//       const paymentIntent = await retrievePaymentIntent(session.payment_intent);
//       if (paymentIntent.status !== "succeeded") {
//         break;
//       }

//       await eventTicketService.createMultipleEventTickets(paymentIntent, session);
//       break;
//     }

//     default:
//       logger.error("Unhandled payment action:", action);
//   }
// }

async function handlePaymentIntentSucceeded(
  paymentIntent: Stripe.PaymentIntent
) {
  const sessions = await retrieveCheckoutSessions(paymentIntent.id);

  if (sessions.data.length === 0) {
    throw new ApiError(httpStatus.NOT_FOUND, "Session not found");
  }

  const session = sessions.data[0];
  const { action } = session.metadata || {};

  switch (action) {
    case PaymentActionEnum.BUY_EVENT_TICKET: {
      const eventInfo = await eventService.getEventById(
        session.metadata?.eventId ?? ""
      );

      if (!eventInfo) {
        throw new ApiError(httpStatus.NOT_FOUND, "Event not found");
      }

      const eventBookingInfo = await eventService.createEventBooking(
        paymentIntent,
        session,
        eventInfo
      );

      await Promise.allSettled([
        eventService.updateMultipleEventTicketSales(eventBookingInfo),
        emailService.sendEventTicketBookingConfirmationEmail(
          eventBookingInfo,
          eventInfo
        ),
      ]);
      break;
    }

    default:
      logger.error("Unhandled payment action:", action);
  }
}

export {
  createCheckoutSession,
  constructWebhookEvent,
  // handleCheckoutSessionCompleted,
  handlePaymentIntentSucceeded,
};
