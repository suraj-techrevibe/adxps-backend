import mongoose, { HydratedDocument } from "mongoose";

import { paginate, toJSON } from "../plugins";
import {
  EventPromotionDiscountTypeEnum,
  EventPromotionStatusEnum,
  EventPromotionTypeEnum,
} from "../lib/enums";
import { IPaginateOptions, ITimestamps, PaginatedData } from "../lib/types";

interface IEventPromotion {
  eventId: mongoose.Types.ObjectId | null;
  type: EventPromotionTypeEnum;
  code: string;
  recipientEmail: string | null;
  discountType: EventPromotionDiscountTypeEnum;
  discountValue: number;
  initialBalance: number | null;
  balance: number | null;
  currency: string;
  eligibleTicketVariants: string[];
  minimumOrderAmount: number;
  maximumDiscountAmount: number | null;
  validFrom: Date | null;
  validUntil: Date | null;
  usageLimit: number | null;
  perCustomerLimit: number | null;
  usedCount: number;
  status: EventPromotionStatusEnum;
  createdBy: mongoose.Types.ObjectId | null;
  createdByRole: string | null;
  isDeleted?: boolean;
  deletedAt?: Date | null;
}

interface IEventPromotionModel extends mongoose.Model<
  IEventPromotion & ITimestamps
> {
  paginate: (
    filter: any,
    options: IPaginateOptions
  ) => Promise<PaginatedData<IEventPromotion & ITimestamps & { id: string }>>;
  toJSON: (
    schema: any
  ) => Promise<IEventPromotion & ITimestamps & { id: string }>;
}

const eventPromotionSchema = new mongoose.Schema<IEventPromotion>(
  {
    eventId: {
      type: mongoose.SchemaTypes.ObjectId,
      ref: "Event",
      default: null,
    },
    type: {
      type: String,
      enum: Object.values(EventPromotionTypeEnum),
      default: EventPromotionTypeEnum.PROMO_CODE,
    },
    code: { type: String, required: true, trim: true, uppercase: true },
    recipientEmail: {
      type: String,
      default: null,
      lowercase: true,
      trim: true,
    },
    discountType: {
      type: String,
      enum: Object.values(EventPromotionDiscountTypeEnum),
      required: true,
    },
    discountValue: { type: Number, required: true, min: 0 },
    initialBalance: { type: Number, default: null, min: 0 },
    balance: { type: Number, default: null, min: 0 },
    currency: { type: String, required: true, uppercase: true },
    eligibleTicketVariants: { type: [String], default: [] },
    minimumOrderAmount: { type: Number, default: 0, min: 0 },
    maximumDiscountAmount: { type: Number, default: null, min: 0 },
    validFrom: { type: Date, default: null },
    validUntil: { type: Date, default: null },
    usageLimit: { type: Number, default: null, min: 1 },
    perCustomerLimit: { type: Number, default: null, min: 1 },
    usedCount: { type: Number, default: 0, min: 0 },
    status: {
      type: String,
      enum: Object.values(EventPromotionStatusEnum),
      default: EventPromotionStatusEnum.DRAFT,
    },
    createdBy: {
      type: mongoose.SchemaTypes.ObjectId,
      ref: "User",
      default: null,
    },
    createdByRole: { type: String, default: null },
    isDeleted: { type: Boolean, default: false },
    deletedAt: { type: Date, default: null },
  },
  { timestamps: true, collection: "eventPromotions" }
);

eventPromotionSchema.index({ code: 1, eventId: 1 }, { unique: true });
eventPromotionSchema.index({ eventId: 1, status: 1, validUntil: 1 });
eventPromotionSchema.index({ eventId: 1, createdAt: -1 });
eventPromotionSchema.plugin(toJSON);
eventPromotionSchema.plugin(paginate);

const eventPromotionModel = mongoose.model<
  IEventPromotion,
  IEventPromotionModel
>("EventPromotion", eventPromotionSchema);

type HydratedEventPromotion = HydratedDocument<IEventPromotion & ITimestamps>;

export {
  eventPromotionModel,
  type HydratedEventPromotion,
  type IEventPromotion,
};
