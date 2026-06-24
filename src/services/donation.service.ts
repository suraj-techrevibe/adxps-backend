import { addMinutes } from "date-fns";
import Stripe from "stripe";

import { donationModel } from "../models/donation.model";
import { eventModel } from "../models";
import * as stripeService from "./stripe.service";
import { config } from "../constants/config";
import { StripePaymentActionEnum } from "../lib/enums";
import { logger } from "../utils/logger";

async function createDonationCheckoutSession(
  eventSlug: string,
  amount: number,
  currency: string,
  donor?: { name?: string; email?: string; phone?: string },
  message?: string,
  ticketVariant?: string
) {
  let eventId: string | null = null;

  const eventDoc = await eventModel.findOne({ slug: eventSlug });
  if (eventDoc) {
    eventId = eventDoc.id;
  }

  const donation = await donationModel.create({
    amount,
    currency,
    donor: {
      name: donor?.name ?? null,
      email: donor?.email ?? null,
      phone: donor?.phone ?? null,
    },
    eventSlug,
    eventId,
    message: message ?? null,
    ticketVariant: ticketVariant ?? null,
    paymentStatus: "PENDING",
    expiredAt: addMinutes(new Date(), 5),
  });

  const lineItems: Array<Stripe.Checkout.SessionCreateParams.LineItem> = [
    {
      price_data: {
        currency: currency.toLowerCase(),
        product_data: {
          name: ticketVariant ? `${ticketVariant} Ticket` : "Donation",
          description: eventDoc
            ? `Registration for "${eventDoc.title}"`
            : "Event registration",
        },
        unit_amount: Math.floor(amount * 100),
      },
      quantity: 1,
    },
  ];

  const isTicketRegistration = !!ticketVariant;

  const metadata: Record<string, string> = {
    action: isTicketRegistration
      ? StripePaymentActionEnum.REGISTER_EVENT_TICKET
      : StripePaymentActionEnum.DONATE_EVENT,
    eventSlug,
    amount: amount.toString(),
    currency,
    donationId: donation.id,
  };

  if (eventId) metadata.eventId = eventId;
  if (ticketVariant) metadata.ticketVariant = ticketVariant;

  const session = await stripeService.createCheckoutSession(
    lineItems,
    metadata,
    `${config.serverDomain}/v1/donations/callback/success?session_id={CHECKOUT_SESSION_ID}`,
    `${config.serverDomain}/v1/donations/callback/cancel?session_id={CHECKOUT_SESSION_ID}`,
    donor?.email ?? undefined
  );

  donation.sessionId = session.id;
  donation.expiredAt = addMinutes(new Date(), 5);
  await donation.save();

  return { url: session.url };
}

async function handleDonationSuccess(
  paymentIntent: Stripe.PaymentIntent,
  checkoutSession: Stripe.Checkout.Session
) {
  const sessionId = checkoutSession.id;
  const metadata = checkoutSession.metadata || {};
  const donationId = metadata.donationId;
  const customerDetails = checkoutSession.customer_details;

  let donation = await donationModel.findOne({ sessionId });

  if (!donation && donationId) {
    donation = await donationModel.findById(donationId);
  }

  if (donation) {
    donation.paymentStatus = "SUCCESS";
    donation.paymentIntentId = paymentIntent.id;
    donation.sessionId = sessionId;

    if (customerDetails) {
      if (customerDetails.name) donation.donor.name = customerDetails.name;
      if (customerDetails.email) donation.donor.email = customerDetails.email;
      if (customerDetails.phone) donation.donor.phone = customerDetails.phone;
    }

    if (!donation.donor.email && paymentIntent.receipt_email) {
      donation.donor.email = paymentIntent.receipt_email;
    }

    if (!donation.ticketVariant && metadata.ticketVariant) {
      donation.ticketVariant = metadata.ticketVariant;
    }

    await donation.save();
    return donation;
  }

  donation = await donationModel.create({
    amount: parseFloat(metadata.amount || "0"),
    currency: metadata.currency || "AUD",
    donor: {
      name: customerDetails?.name || metadata.donorName || null,
      email:
        customerDetails?.email ||
        paymentIntent.receipt_email ||
        metadata.donorEmail ||
        null,
      phone: customerDetails?.phone || metadata.donorPhone || null,
    },
    eventSlug: metadata.eventSlug || null,
    eventId: metadata.eventId || null,
    sessionId,
    paymentIntentId: paymentIntent.id,
    paymentStatus: "SUCCESS",
    ticketVariant: metadata.ticketVariant || null,
    expiredAt: new Date(),
  });

  return donation;
}

async function markDonationAsFailedBySession(sessionId: string) {
  try {
    const result = await donationModel.updateOne(
      { sessionId, paymentStatus: "PENDING" },
      { $set: { paymentStatus: "FAILED" } }
    );

    if (result.modifiedCount > 0) {
      logger.info(`Donation for session ${sessionId} marked as FAILED (user cancelled)`);
    }
  } catch (error) {
    logger.error("Failed to mark donation as cancelled:", error);
  }
}

async function markExpiredDonationsAsFailed() {
  try {
    const result = await donationModel.updateMany(
      {
        paymentStatus: "PENDING",
        expiredAt: { $lte: new Date() },
      },
      {
        $set: { paymentStatus: "FAILED" },
      }
    );

    if (result.modifiedCount > 0) {
      logger.info(
        `Marked ${result.modifiedCount} expired donation(s) as FAILED`
      );
    }
  } catch (error) {
    logger.error("Failed to mark expired donations:", error);
  }
}

let cleanupInterval: ReturnType<typeof setInterval> | null = null;

function startDonationCleanup(intervalMs: number = 60_000) {
  if (cleanupInterval) return;
  cleanupInterval = setInterval(markExpiredDonationsAsFailed, intervalMs);
  markExpiredDonationsAsFailed();
}

function stopDonationCleanup() {
  if (cleanupInterval) {
    clearInterval(cleanupInterval);
    cleanupInterval = null;
  }
}

async function queryDonations(
  filter: Record<string, any> = {},
  options: Record<string, any> = {}
) {
  await markExpiredDonationsAsFailed();
  return await donationModel.paginate(filter, options);
}

async function getDonationById(id: string) {
  return await donationModel.findById(id);
}

export {
  createDonationCheckoutSession,
  handleDonationSuccess,
  markDonationAsFailedBySession,
  markExpiredDonationsAsFailed,
  startDonationCleanup,
  stopDonationCleanup,
  queryDonations,
  getDonationById,
};
