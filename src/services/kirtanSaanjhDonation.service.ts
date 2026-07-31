import httpStatus from "http-status";

import { ApiError } from "../utils/apiError";
import { kirtanSaanjhDonationModel } from "../models";
import { kirtanSaanjhDonationValidation } from "../validations";
import { BookingPaymentStatusEnum } from "../lib/enums";

const HORAC_SHARE = 0.1;

async function createKirtanSaanjhDonationRecord(
  payload: kirtanSaanjhDonationValidation.CreateKirtanSaanjhDonationCheckoutRequest["body"],
  stripeSessionId: string,
  userId: string | null
) {
  const horacShare = payload.amount * HORAC_SHARE;

  return await kirtanSaanjhDonationModel.create({
    amount: payload.amount,
    currency: payload.currency,
    donorName: payload.donorName || "",
    donorEmail: payload.donorEmail || "",
    horacShare,
    stripeSessionId,
    userId,
  });
}

async function markDonationPaid(
  stripeSessionId: string,
  stripePaymentIntentId: string,
  amountReceived: number,
  currency: string
) {
  const donation = await kirtanSaanjhDonationModel.findOne({
    stripeSessionId,
  });

  if (!donation) {
    throw new ApiError(httpStatus.NOT_FOUND, "No donation found for this session");
  }

    if (donation.payment.status === BookingPaymentStatusEnum.PAID) {
    return donation;
  }

  donation.payment.status = BookingPaymentStatusEnum.PAID;
  donation.payment.amount = amountReceived / 100;
  donation.payment.currency = currency.toUpperCase();
  donation.payment.paidAt = new Date();
  donation.stripePaymentIntentId = stripePaymentIntentId;
  donation.expiresAt = undefined;
  await donation.save();

  return donation;
}

const DURATION_MAP: Record<string, number> = {
  "7d": 7,
  "14d": 14,
  "30d": 30,
  "90d": 90,
};

async function getTotalRaised(duration?: string): Promise<{ totalRaised: number; raised30Days: number }> {
  const days = DURATION_MAP[duration || "30d"] ?? 30;
  const cutoff = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

  const [allTimeResult, recentResult] = await Promise.all([
    kirtanSaanjhDonationModel.aggregate([
      { $match: { "payment.status": BookingPaymentStatusEnum.PAID, isDeleted: { $ne: true } } },
      { $group: { _id: null, total: { $sum: "$payment.amount" } } },
    ]),
    kirtanSaanjhDonationModel.aggregate([
      { $match: { "payment.status": BookingPaymentStatusEnum.PAID, isDeleted: { $ne: true }, createdAt: { $gte: cutoff } } },
      { $group: { _id: null, total: { $sum: "$payment.amount" } } },
    ]),
  ]);

  return {
    totalRaised: allTimeResult.length > 0 ? allTimeResult[0].total : 0,
    raised30Days: recentResult.length > 0 ? recentResult[0].total : 0,
  };
}

async function queryKirtanSaanjhDonations(
  filter: Record<string, any> = {},
  options: Record<string, any> = {}
) {
  filter.isDeleted = { $ne: true };
  return await kirtanSaanjhDonationModel.paginate(filter, options);
}

async function getKirtanSaanjhDonationById(id: string) {
  return await kirtanSaanjhDonationModel.findById(id);
}

async function deleteKirtanSaanjhDonationById(id: string) {
  const donation = await getKirtanSaanjhDonationById(id);
  if (!donation) {
    throw new ApiError(httpStatus.NOT_FOUND, "No donation found");
  }
  donation.isDeleted = true;
  donation.deletedAt = new Date();
  await donation.save();
  return donation;
}

export {
  createKirtanSaanjhDonationRecord,
  markDonationPaid,
  getTotalRaised,
  queryKirtanSaanjhDonations,
  getKirtanSaanjhDonationById,
  deleteKirtanSaanjhDonationById,
};
