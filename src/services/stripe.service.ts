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

async function listLineItems(sessionId: string) {
  return stripe.checkout.sessions.listLineItems(sessionId);
}

async function retrievePaymentIntent(
  paymentIntent: string | Stripe.PaymentIntent
) {
  const paymentIntentId =
    typeof paymentIntent === "string" ? paymentIntent : paymentIntent.id;

  return await stripe.paymentIntents.retrieve(paymentIntentId);
}

async function retrieveCheckoutSessions(paymentIntentId: string) {
  return await stripe.checkout.sessions.list({
    payment_intent: paymentIntentId,
    expand: ["data.line_items"],
  });
}

async function retrieveProductById(productId: string) {
  return await stripe.products.retrieve(productId);
}

async function handlePaymentIntentSucceeded(
  paymentIntent: Stripe.PaymentIntent
) {
  const checkoutSessions = await retrieveCheckoutSessions(paymentIntent.id);

  if (checkoutSessions.data.length === 0) {
    logger.error("Checkout Session not found for the given paymentIntentId");
    throw new ApiError(httpStatus.NOT_FOUND, "Session not found");
  }

  const checkoutSession = checkoutSessions.data[0];
  const { action } = checkoutSession.metadata || {};

  switch (action) {
    case PaymentActionEnum.BUY_EVENT_TICKET: {
      const eventInfo = await eventService.getEventById(
        checkoutSession.metadata?.eventId ?? ""
      );

      if (!eventInfo) {
        logger.error(
          "Event not found for the given eventId from checkoutSession's metatag"
        );
        throw new ApiError(
          httpStatus.NOT_FOUND,
          "Event not found for the given eventId from checkoutSession's metatag"
        );
      }

      const eventBookingInfo = await eventService.createEventBooking(
        paymentIntent,
        checkoutSession,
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
  retrieveCheckoutSessions,
  retrievePaymentIntent,
  retrieveProductById,
  listLineItems,
  handlePaymentIntentSucceeded,
};
