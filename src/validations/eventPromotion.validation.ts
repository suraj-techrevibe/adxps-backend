import { z } from "zod";
import mongoose from "mongoose";
import {
  EventPromotionDiscountTypeEnum,
  EventPromotionStatusEnum,
  EventPromotionTypeEnum,
} from "../lib/enums";

const objectId = z.string().refine(mongoose.isValidObjectId, {
  message: "Id is invalid",
});

const promotionBody = z.object({
  type: z.nativeEnum(EventPromotionTypeEnum).optional(),
  code: z.string().trim().min(3).max(40),
  recipientEmail: z.string().email().nullable().optional(),
  discountType: z.nativeEnum(EventPromotionDiscountTypeEnum),
  discountValue: z.number().positive(),
  currency: z.string().trim().length(3).toUpperCase(),
  eligibleTicketVariants: z.array(z.string().trim()).optional(),
  minimumOrderAmount: z.number().min(0).optional(),
  maximumDiscountAmount: z.number().positive().nullable().optional(),
  validFrom: z.string().datetime().nullable().optional(),
  validUntil: z.string().datetime().nullable().optional(),
  usageLimit: z.number().int().positive().nullable().optional(),
  perCustomerLimit: z.number().int().positive().nullable().optional(),
  status: z.nativeEnum(EventPromotionStatusEnum).optional(),
});

const listPromotions = z.object({
  query: z.object({
    eventId: objectId.optional(),
    status: z
      .union([
        z.nativeEnum(EventPromotionStatusEnum),
        z.array(z.nativeEnum(EventPromotionStatusEnum)),
      ])
      .optional(),
    type: z.nativeEnum(EventPromotionTypeEnum).optional(),
    code: z.string().optional(),
    limit: z.coerce.number().int().positive().optional(),
    page: z.coerce.number().int().positive().optional(),
  }),
});

const createPromotion = z.object({
  params: z.object({ eventId: objectId }),
  body: promotionBody,
});

const getPromotion = z.object({
  params: z.object({ eventId: objectId, promotionId: objectId }),
});

const updatePromotion = z.object({
  params: z.object({ eventId: objectId, promotionId: objectId }),
  body: promotionBody.partial(),
});

const changePromotionStatus = z.object({
  params: z.object({ eventId: objectId, promotionId: objectId }),
  body: z.object({ status: z.nativeEnum(EventPromotionStatusEnum) }),
});

const validatePromotion = z.object({
  params: z.object({ eventSlug: z.string().trim().min(1) }),
  body: z.object({
    code: z.string().trim().min(1),
    tickets: z
      .array(
        z.object({
          variant: z.string().trim().min(1),
          quantity: z.number().int().positive(),
        })
      )
      .min(1),
  }),
});

export type CreatePromotionRequest = z.infer<typeof createPromotion>;
export type ValidatePromotionRequest = z.infer<typeof validatePromotion>;

export {
  listPromotions,
  createPromotion,
  getPromotion,
  updatePromotion,
  changePromotionStatus,
  validatePromotion,
};
