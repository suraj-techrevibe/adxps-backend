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
  const contribution = await kirtanSaanjhDonationModel.findOne({
    stripeSessionId,
  });

  if (!contribution) {
    throw new ApiError(httpStatus.NOT_FOUND, "No contribution found for this session");
  }

  if (contribution.payment.status === BookingPaymentStatusEnum.PAID) {
    return { contribution, wasAlreadyPaid: true };
  }

  const updatedContribution = await kirtanSaanjhDonationModel.findOneAndUpdate(
    {
      _id: contribution._id,
      "payment.status": { $ne: BookingPaymentStatusEnum.PAID },
    },
    {
      $set: {
        "payment.status": BookingPaymentStatusEnum.PAID,
        "payment.amount": amountReceived / 100,
        "payment.currency": currency.toUpperCase(),
        "payment.paidAt": new Date(),
        stripePaymentIntentId,
      },
      $unset: { expiresAt: 1 },
    },
    { new: true }
  );

  if (!updatedContribution) {
    const alreadyPaidContribution = await kirtanSaanjhDonationModel.findById(
      contribution._id
    );
    if (alreadyPaidContribution) {
      return { contribution: alreadyPaidContribution, wasAlreadyPaid: true };
    }
    throw new ApiError(
      httpStatus.NOT_FOUND,
      "No contribution found for this session"
    );
  }

  return { contribution: updatedContribution, wasAlreadyPaid: false };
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
  const raisedAmount = { $ifNull: ["$payment.amount", "$amount"] };

  const [allTimeResult, recentResult] = await Promise.all([
    kirtanSaanjhDonationModel.aggregate([
      { $match: { "payment.status": BookingPaymentStatusEnum.PAID, isDeleted: { $ne: true } } },
      { $group: { _id: null, total: { $sum: raisedAmount } } },
    ]),
    kirtanSaanjhDonationModel.aggregate([
      { $match: { "payment.status": BookingPaymentStatusEnum.PAID, isDeleted: { $ne: true }, "payment.paidAt": { $gte: cutoff } } },
      { $group: { _id: null, total: { $sum: raisedAmount } } },
    ]),
  ]);

  return {
    totalRaised: allTimeResult.length > 0 ? allTimeResult[0].total : 0,
    raised30Days: recentResult.length > 0 ? recentResult[0].total : 0,
  };
}

async function queryKirtanSaanjhDonations(
  filter: Record<string, unknown> = {},
  options: Record<string, unknown> = {}
) {
  filter.isDeleted = { $ne: true };
  return await kirtanSaanjhDonationModel.paginate(filter, options);
}

async function getKirtanSaanjhDonationById(id: string) {
  return await kirtanSaanjhDonationModel.findById(id);
}

async function deleteKirtanSaanjhDonationById(id: string) {
  const contribution = await getKirtanSaanjhDonationById(id);
  if (!contribution) {
    throw new ApiError(httpStatus.NOT_FOUND, "No contribution found");
  }
  contribution.isDeleted = true;
  contribution.deletedAt = new Date();
  await contribution.save();
  return contribution;
}

export {
  createKirtanSaanjhDonationRecord,
  markDonationPaid,
  getTotalRaised,
  queryKirtanSaanjhDonations,
  getKirtanSaanjhDonationById,
  deleteKirtanSaanjhDonationById,
};
