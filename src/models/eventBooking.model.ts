import mongoose, { HydratedDocument } from "mongoose";

import { paginate, toJSON } from "../plugins";
import { IPaginateOptions, ITimestamps, PaginatedData } from "../lib/types";
import {
  EventBookingTicketStatusEnum,
  EventBookingPaymentStatusEnum,
} from "../lib/enums";

interface IEventBookingTicket {
  id: string;
  variant: string;
  price: number;
  status: EventBookingTicketStatusEnum;
}

interface IEventBooking {
  referenceNumber: string;
  eventId: mongoose.Types.ObjectId;
  customer: {
    name: string;
    email: string;
    phone: string;
  };
  currency: string | null;
  totalAmount: number;
  subtotalAmount: number;
  discountAmount: number;
  promotionId: mongoose.Types.ObjectId | null;
  promotionCode: string | null;
  totalBookingFee: number;
  grossAmount: number;
  stripeProcessingFee: number;
  gstAmount: number;
  platformFeePercent: number;
  platformFeeAmount: number;
  netAmount: number;
  tickets: IEventBookingTicket[];
  payment: {
    method: string;
    status: EventBookingPaymentStatusEnum;
    disputeId?: string | null;
    disputeStatus?: string | null;
    refundedAmount?: number;
  };
  sessionId: string | null;
  paymentIntentId: string | null;
  expiredAt: Date;
  userId: mongoose.Types.ObjectId | null;
  isAdminBooking: boolean;
  isDeleted?: boolean;
  deletedAt?: Date;
}

interface IEventBookingModel extends mongoose.Model<
  IEventBooking & ITimestamps
> {
  paginate: (
    filter: any,
    options: IPaginateOptions
  ) => Promise<PaginatedData<IEventBooking & ITimestamps & { id: string }>>;
  toJSON: (
    schema: any
  ) => Promise<IEventBooking & ITimestamps & { id: string }>;
}

const eventBookingTicketSchema = new mongoose.Schema<IEventBookingTicket>(
  {
    id: {
      type: String,
      unique: true,
      trim: true,
      required: true,
    },
    variant: {
      type: String,
      trim: true,
      required: true,
    },
    price: {
      type: Number,
      required: true,
    },
    status: {
      type: String,
      enum: Object.values(EventBookingTicketStatusEnum),
      default: EventBookingTicketStatusEnum.VALID,
    },
  },
  {
    _id: false,
  }
);

const eventBookingSchema = new mongoose.Schema<IEventBooking>(
  {
    referenceNumber: {
      type: String,
      unique: true,
      trim: true,
      required: true,
    },
    eventId: {
      type: mongoose.SchemaTypes.ObjectId,
      ref: "Event",
      required: true,
    },
    customer: {
      type: {
        name: {
          type: String,
          trim: true,
        },
        email: {
          type: String,
          trim: true,
        },
        phone: {
          type: String,
          trim: true,
        },
      },
      required: true,
      _id: false,
    },
    currency: {
      type: String,
      default: null,
    },
    totalAmount: {
      type: Number,
      default: 0,
    },
    subtotalAmount: { type: Number, default: 0 },
    discountAmount: { type: Number, default: 0 },
    promotionId: {
      type: mongoose.SchemaTypes.ObjectId,
      ref: "EventPromotion",
      default: null,
    },
    promotionCode: { type: String, default: null },
    totalBookingFee: {
      type: Number,
      default: 0,
    },
    grossAmount: { type: Number, default: 0 },
    stripeProcessingFee: { type: Number, default: 0 },
    gstAmount: { type: Number, default: 0 },
    platformFeePercent: { type: Number, default: 5 },
    platformFeeAmount: { type: Number, default: 0 },
    netAmount: { type: Number, default: 0 },
    tickets: {
      type: [eventBookingTicketSchema],
      default: [],
    },
    payment: {
      type: {
        method: {
          type: String,
          required: true,
        },
        status: {
          type: String,
          enum: Object.values(EventBookingPaymentStatusEnum),
          default: EventBookingPaymentStatusEnum.PENDING,
        },
        disputeId: { type: String, default: null },
        disputeStatus: { type: String, default: null },
        refundedAmount: { type: Number, default: 0 },
      },
      required: true,
      _id: false,
    },
    sessionId: {
      type: String,
      default: null,
    },
    paymentIntentId: {
      type: String,
      default: null,
    },
    expiredAt: {
      type: Date,
      required: true,
    },
    userId: {
      type: mongoose.SchemaTypes.ObjectId,
      ref: "User",
      default: null,
    },
    isAdminBooking: {
      type: Boolean,
      default: false,
    },
    isDeleted: { type: Boolean, default: false },
    deletedAt: { type: Date, default: null },
  },
  {
    timestamps: true,
    collection: "eventBookings",
  }
);

eventBookingSchema.plugin(toJSON);
eventBookingSchema.plugin(paginate);
eventBookingSchema.index({ createdAt: -1 });
eventBookingSchema.index({ userId: 1, createdAt: -1 });
eventBookingSchema.index({ eventId: 1, createdAt: -1 });
eventBookingSchema.index({ "payment.status": 1, createdAt: -1 });
eventBookingSchema.index({ eventId: 1, "payment.status": 1, createdAt: -1 });
eventBookingSchema.index(
  { sessionId: 1 },
  { unique: true, partialFilterExpression: { sessionId: { $type: "string" } } }
);
eventBookingSchema.index(
  { paymentIntentId: 1 },
  {
    unique: true,
    partialFilterExpression: { paymentIntentId: { $type: "string" } },
  }
);

const eventBookingModel = mongoose.model<IEventBooking, IEventBookingModel>(
  "EventBooking",
  eventBookingSchema
);

type HydratedEventBooking = HydratedDocument<IEventBooking & ITimestamps>;

export { eventBookingModel, type HydratedEventBooking };
