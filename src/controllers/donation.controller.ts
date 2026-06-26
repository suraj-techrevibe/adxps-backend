import express from "express";
import httpStatus from "http-status";

import { ApiError } from "../utils/apiError";
import { catchAsync } from "../utils/catchAsync";
import { filterObject } from "../utils/filterObject";
import { config } from "../constants/config";
import { donationService, eventService, stripeService } from "../services";

const createDonationCheckout = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const { amount, currency, donor, message, ticketVariant } = req.body;
    const eventSlug = req.params.eventSlug as string;

    const eventDoc = await eventService.getEventBySlug(eventSlug);

    if (!eventDoc) {
      throw new ApiError(
        httpStatus.NOT_FOUND,
        "No event found with the provided slug"
      );
    }

    if (amount === 0) {
      if (!donor?.name || !donor?.email || !donor?.phone) {
        throw new ApiError(
          httpStatus.BAD_REQUEST,
          "Donor name, email, and phone are required for free registration"
        );
      }

      if (!ticketVariant) {
        throw new ApiError(
          httpStatus.BAD_REQUEST,
          "Ticket variant is required for free registration"
        );
      }

      await donationService.createFreeDonationBooking(
        eventSlug,
        donor,
        ticketVariant
      );

      res.status(httpStatus.CREATED).send({ success: true });
      return;
    }

    let resolvedCurrency = currency || eventDoc.currency || "AUD";
    if (resolvedCurrency.toUpperCase() === "NPR") {
      resolvedCurrency = "AUD";
    }

    const result = await donationService.createDonationCheckoutSession(
      eventSlug,
      amount,
      resolvedCurrency,
      donor,
      message,
      ticketVariant
    );

    res.status(httpStatus.OK).send(result);
  }
);

const getDonations = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const filters = filterObject(req.query, ["keywords", "eventSlug"]);
    const options = filterObject(req.query, ["sortBy", "limit", "page"]);

    const andQueries: any[] = [];

    if (filters.keywords) {
      andQueries.push({
        $or: [
          { "donor.name": { $regex: filters.keywords, $options: "i" } },
          { "donor.email": { $regex: filters.keywords, $options: "i" } },
          { "donor.phone": { $regex: filters.keywords, $options: "i" } },
          { eventSlug: { $regex: filters.keywords, $options: "i" } },
        ],
      });
    }

    if (filters.eventSlug) {
      andQueries.push({ eventSlug: filters.eventSlug });
    }

    const filterQueries =
      andQueries.length > 1 ? { $and: andQueries } : andQueries[0] || {};

    const result = await donationService.queryDonations(filterQueries, options);
    res.status(httpStatus.OK).send(result);
  }
);

const getDonationById = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const donationDoc = await donationService.getDonationById(
      req.params.donationId as string
    );

    if (!donationDoc) {
      throw new ApiError(httpStatus.NOT_FOUND, "No donation found");
    }

    res.status(httpStatus.OK).send(donationDoc);
  }
);

const donationCallbackSuccess = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const sessionId = req.query.session_id as string;

    if (!sessionId) {
      return res.redirect(`${config.clientDomains.event}/donate/cancel`);
    }

    try {
      const checkoutSession = await stripeService.retrieveCheckoutSessionById(sessionId);

      if (!checkoutSession) {
        return res.redirect(`${config.clientDomains.event}/donate/cancel`);
      }

      if (checkoutSession.payment_status === "paid") {
        const paymentIntentId = checkoutSession.payment_intent as string;
        const paymentIntent = await stripeService.retrievePaymentIntent(paymentIntentId);
        await donationService.handleDonationSuccess(paymentIntent, checkoutSession);
      }

      return res.redirect(`${config.clientDomains.event}/donate/success`);
    } catch {
      return res.redirect(`${config.clientDomains.event}/donate/success`);
    }
  }
);

const donationCallbackCancel = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const sessionId = req.query.session_id as string;

    if (sessionId) {
      await donationService.markDonationAsFailedBySession(sessionId);
    }

    return res.redirect(`${config.clientDomains.event}/donate/cancel`);
  }
);

export {
  createDonationCheckout,
  getDonations,
  getDonationById,
  donationCallbackSuccess,
  donationCallbackCancel,
};
