import httpStatus from "http-status";
import mongoose from "mongoose";

import { ApiError } from "../utils/apiError";
import { eventBookingModel, eventModel, eventPromotionModel } from "../models";
import {
  EventPromotionDiscountTypeEnum,
  EventPromotionStatusEnum,
  EventPromotionTypeEnum,
} from "../lib/enums";
import { eventPromotionValidation } from "../validations";

type TicketSelection = { variant: string; quantity: number };

const normalizeCode = (code: string) => code.trim().toUpperCase();

async function getPromotionById(id: string) {
  return eventPromotionModel.findOne({
    _id: id,
    isDeleted: { $ne: true },
  });
}

async function queryPromotions(
  filter: Record<string, unknown>,
  options: Record<string, unknown> = {}
) {
  filter.isDeleted = { $ne: true };
  if (typeof filter.code === "string" && filter.code)
    filter.code = { $regex: normalizeCode(filter.code), $options: "i" };
  return eventPromotionModel.paginate(filter, options);
}

async function createPromotion(
  eventId: string,
  payload: eventPromotionValidation.CreatePromotionRequest["body"],
  user: { id: string; role: string }
) {
  const event = await eventModel.findById(eventId);
  if (!event) throw new ApiError(httpStatus.NOT_FOUND, "Event not found");

  const code = normalizeCode(payload.code);
  const exists = await eventPromotionModel.exists({
    eventId,
    code,
    isDeleted: { $ne: true },
  });
  if (exists)
    throw new ApiError(
      httpStatus.CONFLICT,
      "Promotion code already exists for this event"
    );

  if (
    payload.discountType === EventPromotionDiscountTypeEnum.PERCENTAGE &&
    payload.discountValue > 100
  ) {
    throw new ApiError(
      httpStatus.BAD_REQUEST,
      "Percentage discount cannot exceed 100"
    );
  }
  if (
    payload.type === EventPromotionTypeEnum.VOUCHER &&
    payload.discountType !== EventPromotionDiscountTypeEnum.STORED_VALUE
  ) {
    throw new ApiError(
      httpStatus.BAD_REQUEST,
      "Vouchers must use stored value discount type"
    );
  }
  if (
    payload.type !== EventPromotionTypeEnum.VOUCHER &&
    payload.discountType === EventPromotionDiscountTypeEnum.STORED_VALUE
  ) {
    throw new ApiError(
      httpStatus.BAD_REQUEST,
      "Stored value discounts must be vouchers"
    );
  }
  if (
    payload.validFrom &&
    payload.validUntil &&
    new Date(payload.validUntil) <= new Date(payload.validFrom)
  ) {
    throw new ApiError(
      httpStatus.BAD_REQUEST,
      "Valid until must be after valid from"
    );
  }

  return eventPromotionModel.create({
    ...payload,
    eventId,
    code,
    type: payload.type ?? EventPromotionTypeEnum.PROMO_CODE,
    initialBalance:
      payload.discountType === EventPromotionDiscountTypeEnum.STORED_VALUE
        ? payload.discountValue
        : null,
    balance:
      payload.discountType === EventPromotionDiscountTypeEnum.STORED_VALUE
        ? payload.discountValue
        : null,
    status: payload.status ?? EventPromotionStatusEnum.DRAFT,
    eligibleTicketVariants: payload.eligibleTicketVariants ?? [],
    minimumOrderAmount: payload.minimumOrderAmount ?? 0,
    maximumDiscountAmount: payload.maximumDiscountAmount ?? null,
    validFrom: payload.validFrom ? new Date(payload.validFrom) : null,
    validUntil: payload.validUntil ? new Date(payload.validUntil) : null,
    usageLimit: payload.usageLimit ?? null,
    perCustomerLimit: payload.perCustomerLimit ?? null,
    usedCount: 0,
    createdBy: user.id,
    createdByRole: user.role,
  });
}

async function updatePromotion(
  id: string,
  payload: Omit<
    Partial<eventPromotionValidation.CreatePromotionRequest["body"]>,
    "validFrom" | "validUntil"
  > & {
    validFrom?: string | Date | null;
    validUntil?: string | Date | null;
  } & Record<string, unknown>
) {
  const promotion = await getPromotionById(id);
  if (!promotion)
    throw new ApiError(httpStatus.NOT_FOUND, "Promotion not found");
  if (typeof payload.code === "string" && payload.code)
    payload.code = normalizeCode(payload.code);
  if (
    payload.validFrom &&
    (typeof payload.validFrom === "string" || payload.validFrom instanceof Date)
  )
    payload.validFrom = new Date(payload.validFrom);
  if (
    payload.validUntil &&
    (typeof payload.validUntil === "string" || payload.validUntil instanceof Date)
  )
    payload.validUntil = new Date(payload.validUntil);
  if (
    payload.discountType === EventPromotionDiscountTypeEnum.PERCENTAGE &&
    typeof payload.discountValue === "number" &&
    payload.discountValue > 100
  ) {
    throw new ApiError(
      httpStatus.BAD_REQUEST,
      "Percentage discount cannot exceed 100"
    );
  }
  Object.assign(promotion, payload);
  return promotion.save();
}

async function changePromotionStatus(
  id: string,
  status: EventPromotionStatusEnum
) {
  const promotion = await getPromotionById(id);
  if (!promotion)
    throw new ApiError(httpStatus.NOT_FOUND, "Promotion not found");
  promotion.status = status;
  return promotion.save();
}

async function calculatePromotion(
  eventId: string,
  code: string,
  tickets: TicketSelection[],
  userId?: string
) {
  const promotion = await eventPromotionModel.findOne({
    eventId,
    code: normalizeCode(code),
    isDeleted: { $ne: true },
  });
  if (!promotion)
    throw new ApiError(httpStatus.BAD_REQUEST, "Invalid promotion code");
  const now = new Date();
  if (promotion.status !== EventPromotionStatusEnum.ACTIVE) {
    throw new ApiError(httpStatus.BAD_REQUEST, "Promotion is not active");
  }
  if (promotion.validFrom && now < promotion.validFrom) {
    throw new ApiError(httpStatus.BAD_REQUEST, "Promotion is not active yet");
  }
  if (promotion.validUntil && now > promotion.validUntil) {
    throw new ApiError(httpStatus.BAD_REQUEST, "Promotion has expired");
  }
  if (
    promotion.usageLimit !== null &&
    promotion.usedCount >= promotion.usageLimit
  ) {
    throw new ApiError(
      httpStatus.BAD_REQUEST,
      "Promotion usage limit has been reached"
    );
  }
  if (promotion.perCustomerLimit !== null && userId) {
    const customerRedemptions = await eventBookingModel.countDocuments({
      eventId,
      promotionId: promotion.id,
      userId,
      "payment.status": "PAID",
      isDeleted: { $ne: true },
    });
    if (customerRedemptions >= promotion.perCustomerLimit) {
      throw new ApiError(
        httpStatus.BAD_REQUEST,
        "You have reached the promotion limit"
      );
    }
  }

  const event = await eventModel.findById(eventId);
  if (!event) throw new ApiError(httpStatus.NOT_FOUND, "Event not found");

  let subtotal = 0;
  let eligibleSubtotal = 0;
  for (const item of tickets) {
    const ticket = event.tickets.find(
      (candidate) => candidate.variant === item.variant
    );
    if (!ticket)
      throw new ApiError(
        httpStatus.BAD_REQUEST,
        `Ticket variant not found: ${item.variant}`
      );
    const amount = ticket.price * item.quantity;
    subtotal += amount;
    if (
      !promotion.eligibleTicketVariants.length ||
      promotion.eligibleTicketVariants.includes(item.variant)
    ) {
      eligibleSubtotal += amount;
    }
  }
  if (eligibleSubtotal < promotion.minimumOrderAmount) {
    throw new ApiError(
      httpStatus.BAD_REQUEST,
      "Minimum order amount for promotion has not been met"
    );
  }

  let discountAmount =
    promotion.discountType === EventPromotionDiscountTypeEnum.PERCENTAGE
      ? eligibleSubtotal * (promotion.discountValue / 100)
      : promotion.discountType === EventPromotionDiscountTypeEnum.STORED_VALUE
        ? Math.min(promotion.balance ?? 0, eligibleSubtotal)
        : Math.min(promotion.discountValue, eligibleSubtotal);
  if (
    promotion.discountType === EventPromotionDiscountTypeEnum.STORED_VALUE &&
    (promotion.balance ?? 0) <= 0
  ) {
    throw new ApiError(
      httpStatus.BAD_REQUEST,
      "Voucher has no remaining balance"
    );
  }
  if (promotion.maximumDiscountAmount !== null) {
    discountAmount = Math.min(discountAmount, promotion.maximumDiscountAmount);
  }

  return {
    promotion,
    subtotal,
    eligibleSubtotal,
    discountAmount: Math.round(discountAmount * 100) / 100,
  };
}

async function reservePromotionUsage(
  id: string,
  amount: number,
  session: mongoose.ClientSession
) {
  const existing = await eventPromotionModel.findById(id).session(session);
  if (!existing)
    throw new ApiError(
      httpStatus.BAD_REQUEST,
      "Promotion is no longer available"
    );
  const increment: Record<string, number> = { usedCount: 1 };
  if (existing.discountType === EventPromotionDiscountTypeEnum.STORED_VALUE) {
    increment.balance = -amount;
  }
  const query: Record<string, unknown> = {
    _id: id,
    status: EventPromotionStatusEnum.ACTIVE,
    isDeleted: { $ne: true },
    $or: [
      { usageLimit: null },
      { $expr: { $lt: ["$usedCount", "$usageLimit"] } },
    ],
  };
  if (existing.discountType === EventPromotionDiscountTypeEnum.STORED_VALUE) {
    query.$expr = { $gte: ["$balance", amount] };
  }
  const promotion = await eventPromotionModel.findOneAndUpdate(
    query,
    { $inc: increment },
    { new: true, session }
  );
  if (!promotion)
    throw new ApiError(
      httpStatus.BAD_REQUEST,
      "Promotion is no longer available"
    );
  return promotion;
}

async function releasePromotionUsage(
  id: string,
  amount: number,
  session: mongoose.ClientSession
) {
  const promotion = await eventPromotionModel.findById(id).session(session);
  if (!promotion) return null;
  const increment: Record<string, number> = { usedCount: -1 };
  if (promotion.discountType === EventPromotionDiscountTypeEnum.STORED_VALUE) {
    increment.balance = amount;
  }
  return eventPromotionModel.findOneAndUpdate(
    { _id: id, usedCount: { $gt: 0 } },
    { $inc: increment },
    { new: true, session }
  );
}

async function getPromotionAnalytics(filter: Record<string, unknown> = {}) {
  const match = {
    ...filter,
    promotionId: { $ne: null },
    isDeleted: { $ne: true },
    "payment.status": "PAID",
  };
  const [summary, byPromotion] = await Promise.all([
    eventBookingModel.aggregate([
      { $match: match },
      {
        $group: {
          _id: null,
          redemptions: { $sum: 1 },
          grossSubtotal: { $sum: "$subtotalAmount" },
          discountAmount: { $sum: "$discountAmount" },
          netRevenue: { $sum: "$totalAmount" },
        },
      },
    ]),
    eventBookingModel.aggregate([
      { $match: match },
      {
        $group: {
          _id: { promotionId: "$promotionId", code: "$promotionCode" },
          redemptions: { $sum: 1 },
          discountAmount: { $sum: "$discountAmount" },
          netRevenue: { $sum: "$totalAmount" },
        },
      },
      { $sort: { redemptions: -1 } },
    ]),
  ]);
  return {
    summary: summary[0] ?? {
      redemptions: 0,
      grossSubtotal: 0,
      discountAmount: 0,
      netRevenue: 0,
    },
    byPromotion,
  };
}

export {
  normalizeCode,
  getPromotionById,
  queryPromotions,
  createPromotion,
  updatePromotion,
  changePromotionStatus,
  calculatePromotion,
  reservePromotionUsage,
  releasePromotionUsage,
  getPromotionAnalytics,
};
