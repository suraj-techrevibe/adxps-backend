import express from "express";
import httpStatus from "http-status";

import { HydratedUser } from "../models";
import { ApiError } from "../utils/apiError";
import { catchAsync } from "../utils/catchAsync";
import { filterObject } from "../utils/filterObject";
import { kirtanSaanjhDonationService, stripeService } from "../services";
import { StripePaymentActionEnum } from "../lib/enums";
import { config } from "../constants/config";

const createKirtanSaanjhDonationCheckout = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const { amount, currency, donorName, donorEmail } = req.body;

    const lineItems = [
      {
        price_data: {
          currency: (currency as string || "AUD").toLowerCase(),
          product_data: {
            name: "Contribution to Kirtan Saanjh",
            description:
              "Support Kirtan Saanjh — 10% goes to HORAC Nepal children's home",
          },
          unit_amount: Math.round(amount * 100),
        },
        quantity: 1,
      },
    ];

    const metadata: Record<string, string> = {
      action: StripePaymentActionEnum.DONATE_KIRTAN_SAA_NJH,
      amount: String(amount),
      currency: currency as string || "AUD",
    };

    if (donorName) metadata.donorName = donorName;
    if (donorEmail) metadata.donorEmail = donorEmail;

    const customer = req.user as HydratedUser | null;
    if (customer) {
      metadata.userId = customer.id;
    }

    const session = await stripeService.createCheckoutSession(
      "kirtan",
      lineItems,
      metadata,
      `${config.clientDomains.kirtan}/contribution/success`,
      `${config.clientDomains.kirtan}/contribution/cancel`,
      donorEmail || undefined
    );

    await kirtanSaanjhDonationService.createKirtanSaanjhDonationRecord(
      { amount, currency: currency as string || "AUD", donorName, donorEmail },
      session.id,
      customer?.id ?? null
    );

    res.status(httpStatus.OK).send({ url: session.url });
  }
);

const getKirtanSaanjhDonations = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const filters = filterObject(req.query, [
      "payment_status",
      "fiscalYear",
    ]);
    const options = filterObject(req.query, ["sortBy", "limit", "page"]);

    if (filters.payment_status) {
      const statuses = Array.isArray(filters.payment_status)
        ? filters.payment_status
        : [filters.payment_status];
      filters["payment.status"] = { $in: statuses };
      delete filters.payment_status;
    }

    if (filters.fiscalYear) {
      const fiscalYearsList = Array.isArray(filters.fiscalYear)
        ? filters.fiscalYear
        : [filters.fiscalYear];

      const dateRanges = fiscalYearsList
        .map((fy: string) => {
          const [startYearStr, endYearStr] = fy.split("/");
          const startYear = parseInt(startYearStr, 10);
          const endYear = parseInt(endYearStr, 10);
          if (!isNaN(startYear) && !isNaN(endYear)) {
            return {
              $gte: new Date(`${startYear}-07-01T00:00:00.000Z`),
              $lte: new Date(`${endYear}-06-30T23:59:59.999Z`),
            };
          }
          return null;
        })
        .filter(Boolean);

      if (dateRanges.length === 1) {
        filters.createdAt = dateRanges[0];
      } else if (dateRanges.length > 1) {
        filters.$or = dateRanges.map((d) => ({ createdAt: d }));
      }
      delete filters.fiscalYear;
    }

    const result =
      await kirtanSaanjhDonationService.queryKirtanSaanjhDonations(
        filters,
        options
      );
    res.status(httpStatus.OK).send(result);
  }
);

const getKirtanSaanjhDonationById = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const doc =
      await kirtanSaanjhDonationService.getKirtanSaanjhDonationById(
        String(req.params.donationId)
      );

    if (!doc) {
      throw new ApiError(httpStatus.NOT_FOUND, "No contribution found");
    }

    res.status(httpStatus.OK).send(doc);
  }
);

const donationCallbackSuccess = catchAsync(
  async (req: express.Request, res: express.Response) => {
    res.status(httpStatus.OK).send({
      message: "Thank you for your contribution to Kirtan Saanjh!",
    });
  }
);

const donationCallbackCancel = catchAsync(
  async (req: express.Request, res: express.Response) => {
    res.status(httpStatus.OK).send({
      message: "Contribution cancelled. If you change your mind, we'd love your support!",
    });
  }
);

const getKirtanSaanjhTotalRaised = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const duration = req.query.duration as string | undefined;
    const totals = await kirtanSaanjhDonationService.getTotalRaised(duration);
    res.status(httpStatus.OK).send(totals);
  }
);

const deleteKirtanSaanjhDonationById = catchAsync(
  async (req: express.Request, res: express.Response) => {
    await kirtanSaanjhDonationService.deleteKirtanSaanjhDonationById(String(req.params.donationId));
    res.status(httpStatus.NO_CONTENT).send();
  }
);

export {
  createKirtanSaanjhDonationCheckout,
  getKirtanSaanjhDonations,
  getKirtanSaanjhDonationById,
  getKirtanSaanjhTotalRaised,
  donationCallbackSuccess,
  donationCallbackCancel,
  deleteKirtanSaanjhDonationById,
};
