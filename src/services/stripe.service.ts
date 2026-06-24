import Stripe from "stripe";
import httpStatus from "http-status";

import { logger } from "../utils/logger";
import { config } from "../constants/config";
import { ApiError } from "../utils/apiError";
import * as eventService from "./event.service";
import * as donationService from "./donation.service";
import * as emailService from "./email.service";
import { taxFilingModel } from "../models";
import { StripePaymentActionEnum, BookingPaymentStatusEnum } from "../lib/enums";

const stripe = new Stripe(config.stripe.secretKey, {
  apiVersion: "2025-08-27.basil",
});

async function createCheckoutSession(
  lineItems: Array<Stripe.Checkout.SessionCreateParams.LineItem>,
  metadata: Stripe.Metadata,
  successUrl: string,
  cancelUrl: string,
  customerEmail?: string
) {
  return await stripe.checkout.sessions.create({
    line_items: lineItems,
    metadata,
    mode: "payment",
    customer_email: customerEmail,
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

async function retrieveCheckoutSessionById(sessionId: string) {
  return await stripe.checkout.sessions.retrieve(sessionId, {
    expand: ["line_items"],
  });
}

async function retrieveProductById(productId: string) {
  return await stripe.products.retrieve(productId);
}

async function handlePaymentIntentSucceeded(
  paymentIntent: Stripe.PaymentIntent
) {
  const checkoutSessions = await retrieveCheckoutSessions(paymentIntent.id);

  const checkoutSession = checkoutSessions.data[0] ?? null;
  const sessionMetadata = checkoutSession?.metadata ?? {};

  const { action } =
    checkoutSessions.data.length > 0
      ? sessionMetadata
      : paymentIntent.metadata;

  switch (action) {
    case StripePaymentActionEnum.BUY_EVENT_TICKET: {
      if (!checkoutSession) {
        logger.error("No checkout session for BUY_EVENT_TICKET");
        throw new ApiError(httpStatus.NOT_FOUND, "Session not found");
      }

      const { eventDoc, eventBookingDoc } = await eventService.buyEventTickets(
        paymentIntent,
        checkoutSession
      );

      await emailService.sendEventBookingConfirmationEmail(
        eventDoc,
        eventBookingDoc
      );
      break;
    }

    case StripePaymentActionEnum.REGISTER_EVENT_TICKET: {
      const donation = await donationService.handleDonationSuccess(
        paymentIntent,
        checkoutSession
      );

      if (donation?.eventSlug && donation?.ticketVariant) {
        const { eventDoc, eventBookingDoc } = await eventService.createBookingFromDonation({
          eventSlug: donation.eventSlug,
          amount: donation.amount,
          currency: donation.currency,
          ticketVariant: donation.ticketVariant,
          donor: {
            name: donation.donor.name,
            email: donation.donor.email,
            phone: donation.donor.phone,
          },
        });

        await emailService.sendEventBookingConfirmationEmail(
          eventDoc,
          eventBookingDoc,
          "Thank you for your valuable donation!"
        );
      }
      break;
    }

    case StripePaymentActionEnum.DONATE_EVENT: {
      await donationService.handleDonationSuccess(
        paymentIntent,
        checkoutSession
      );
      break;
    }

    case StripePaymentActionEnum.PAY_TAX_FILING_FEE: {
      const filingId =
        sessionMetadata.filingId || paymentIntent.metadata?.filingId;
      if (!filingId) {
        logger.error("No filingId in checkout session metadata");
        break;
      }

      const filing = await taxFilingModel.findById(filingId);
      if (!filing) {
        logger.error(`Tax filing not found: ${filingId}`);
        break;
      }

      if (filing.payment.status === BookingPaymentStatusEnum.PAID) {
        logger.info(`Tax filing ${filingId} already paid`);
        break;
      }

      filing.payment.status = BookingPaymentStatusEnum.PAID;
      filing.payment.amount =
        paymentIntent.amount_received / 100;
      filing.payment.currency = paymentIntent.currency?.toUpperCase();
      filing.payment.paidAt = new Date();
      await filing.save();

      await emailService.sendTaxFilingConfirmationEmail(filing);
      break;
    }

    default:
      logger.error("Unhandled payment action:", action);
  }
}

async function handleCheckoutSessionExpired(
  checkoutSession: Stripe.Checkout.Session
) {
  const { action, filingId } = checkoutSession.metadata || {};

  if (action !== StripePaymentActionEnum.PAY_TAX_FILING_FEE || !filingId) {
    return;
  }

  const filing = await taxFilingModel.findById(filingId);
  if (!filing) {
    logger.error(`Tax filing not found for expired session: ${filingId}`);
    return;
  }

  if (filing.payment.status === BookingPaymentStatusEnum.PAID) {
    return;
  }

  filing.payment.status = BookingPaymentStatusEnum.FAILED;
  await filing.save();
}

async function handlePaymentFailed(paymentIntent: Stripe.PaymentIntent) {
  const checkoutSessions = await retrieveCheckoutSessions(paymentIntent.id);

  if (checkoutSessions.data.length === 0) {
    return;
  }

  const checkoutSession = checkoutSessions.data[0];
  const { action, filingId } = checkoutSession.metadata || {};

  if (action !== StripePaymentActionEnum.PAY_TAX_FILING_FEE || !filingId) {
    return;
  }

  const filing = await taxFilingModel.findById(filingId);
  if (!filing) {
    logger.error(`Tax filing not found for failed payment: ${filingId}`);
    return;
  }

  if (filing.payment.status === BookingPaymentStatusEnum.PAID) {
    return;
  }

  filing.payment.status = BookingPaymentStatusEnum.FAILED;
  await filing.save();
}

export {
  createCheckoutSession,
  constructWebhookEvent,
  retrieveCheckoutSessions,
  retrieveCheckoutSessionById,
  retrievePaymentIntent,
  retrieveProductById,
  listLineItems,
  handlePaymentIntentSucceeded,
  handleCheckoutSessionExpired,
  handlePaymentFailed,
};
