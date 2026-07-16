import Stripe from "stripe";
import httpStatus from "http-status";

import { logger } from "../utils/logger";
import { config } from "../constants/config";
import { ApiError } from "../utils/apiError";
import * as eventService from "./event.service";
import * as emailService from "./email.service";
import * as googleSheetService from "./googlesheet.service";
import * as kirtanSaanjhDonationService from "./kirtanSaanjhDonation.service";
import { taxFilingModel } from "../models";
import { StripePaymentActionEnum, BookingPaymentStatusEnum } from "../lib/enums";

class StripeManager {
  private clients: Map<string, Stripe> = new Map();
  private webhookSecrets: Map<string, string> = new Map();

  getClient(appName: string): Stripe {
    const existing = this.clients.get(appName);
    if (existing) return existing;

    const appConfig = config.stripePerApp[appName];
    const secretKey = appConfig?.secretKey || config.stripe.secretKey;
    const client = new Stripe(secretKey, {
      apiVersion: "2025-08-27.basil",
    });
    this.clients.set(appName, client);
    return client;
  }

  getWebhookSecret(appName: string): string {
    const existing = this.webhookSecrets.get(appName);
    if (existing) return existing;

    const appConfig = config.stripePerApp[appName];
    const secret = appConfig?.webhookSecret || config.stripe.webhookSecret;
    this.webhookSecrets.set(appName, secret);
    return secret;
  }
}

const stripeManager = new StripeManager();

async function createCheckoutSession(
  appName: string,
  lineItems: Array<Stripe.Checkout.SessionCreateParams.LineItem>,
  metadata: Stripe.Metadata,
  successUrl: string,
  cancelUrl: string,
  customerEmail?: string
) {
  const stripe = stripeManager.getClient(appName);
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
  appName: string,
  payload: Buffer,
  sig: string | string[] | undefined
) {
  const stripe = stripeManager.getClient(appName);
  const secret = stripeManager.getWebhookSecret(appName);
  return stripe.webhooks.constructEvent(
    payload,
    sig as string,
    secret
  );
}

async function listLineItems(appName: string, sessionId: string) {
  const stripe = stripeManager.getClient(appName);
  return stripe.checkout.sessions.listLineItems(sessionId);
}

async function retrievePaymentIntent(
  appName: string,
  paymentIntent: string | Stripe.PaymentIntent
) {
  const stripe = stripeManager.getClient(appName);
  const paymentIntentId =
    typeof paymentIntent === "string" ? paymentIntent : paymentIntent.id;

  return await stripe.paymentIntents.retrieve(paymentIntentId);
}

async function retrieveCheckoutSessions(appName: string, paymentIntentId: string) {
  const stripe = stripeManager.getClient(appName);
  return await stripe.checkout.sessions.list({
    payment_intent: paymentIntentId,
    expand: ["data.line_items"],
  });
}

async function retrieveCheckoutSessionById(appName: string, sessionId: string) {
  const stripe = stripeManager.getClient(appName);
  return await stripe.checkout.sessions.retrieve(sessionId, {
    expand: ["line_items"],
  });
}

async function retrieveProductById(appName: string, productId: string) {
  const stripe = stripeManager.getClient(appName);
  return await stripe.products.retrieve(productId);
}

async function handlePaymentIntentSucceeded(
  appName: string,
  paymentIntent: Stripe.PaymentIntent
) {
  const checkoutSessions = await retrieveCheckoutSessions(appName, paymentIntent.id);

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

    case StripePaymentActionEnum.CUSTOM_PRICE_TICKET: {
      const { eventDoc, eventBookingDoc } = await eventService.createCustomPriceBooking(
        paymentIntent,
        checkoutSession
      );

      await emailService.sendEventBookingConfirmationEmail(
        eventDoc,
        eventBookingDoc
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

      await googleSheetService.updateTaxFilingSheet(filing);
      await emailService.sendTaxFilingConfirmationEmail(filing);
      break;
    }

    case StripePaymentActionEnum.DONATE_KIRTAN_SAA_NJH: {
      const donationDoc = await kirtanSaanjhDonationService.markDonationPaid(
        checkoutSession?.id ?? paymentIntent.metadata?.sessionId,
        paymentIntent.id,
        paymentIntent.amount_received,
        paymentIntent.currency
      );

      if (checkoutSession?.customer_details) {
        const { name, email } = checkoutSession.customer_details;
        if (name && !donationDoc.donorName) {
          donationDoc.donorName = name;
        }
        if (email && !donationDoc.donorEmail) {
          donationDoc.donorEmail = email;
        }
        if (name || email) {
          await donationDoc.save();
        }
      }

      await emailService.sendKirtanSaanjhDonationReceiptEmail(donationDoc);
      break;
    }

    default:
      logger.error("Unhandled payment action:", action);
  }
}

async function handleCheckoutSessionExpired(
  appName: string,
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

async function handlePaymentFailed(
  appName: string,
  paymentIntent: Stripe.PaymentIntent
) {
  const checkoutSessions = await retrieveCheckoutSessions(appName, paymentIntent.id);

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
