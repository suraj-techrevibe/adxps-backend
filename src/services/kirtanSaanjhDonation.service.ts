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
  queryKirtanSaanjhDonations,
  getKirtanSaanjhDonationById,
  deleteKirtanSaanjhDonationById,
};
