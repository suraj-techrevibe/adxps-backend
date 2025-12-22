import mongoose, { HydratedDocument } from "mongoose";

import {
  IBookingPayment,
  IBookingWorkflow,
  IPaginateOptions,
  ITimestamps,
  PaginatedData,
} from "../lib/types";
import { paginate, toJSON } from "../plugins";
import {
  BookingPaymentStatusEnum,
  BookingWorkflowStatusEnum,
} from "../lib/enums";

interface ITaxExpertBooking {
  referenceNumber: string;
  firstName: string;
  lastName: string;
  city: string;
  state: string;
  phone: string;
  email: string;
  notes: string | null;
  hasAgreed: boolean;
  workflow: IBookingWorkflow;
  payment: IBookingPayment;
  userId: mongoose.Types.ObjectId | null;
}

interface ITaxExpertBookingModel
  extends mongoose.Model<ITaxExpertBooking & ITimestamps> {
  paginate: (
    filter: any,
    options: IPaginateOptions
  ) => Promise<PaginatedData<ITaxExpertBooking & ITimestamps & { id: string }>>;
  toJSON: (
    schema: any
  ) => Promise<ITaxExpertBooking & ITimestamps & { id: string }>;
}

const bookingWorkflowSchema = new mongoose.Schema<IBookingWorkflow>(
  {
    status: {
      type: String,
      enum: Object.values(BookingWorkflowStatusEnum),
      default: BookingWorkflowStatusEnum.SUBMITTED,
    },
    completedAt: {
      type: Date,
      default: null,
    },
    cancelledAt: {
      type: Date,
      default: null,
    },
    adminNotes: {
      type: String,
      trim: true,
      default: null,
    },
  },
  {
    _id: false,
  }
);

const bookingPaymentSchema = new mongoose.Schema<IBookingPayment>(
  {
    status: {
      type: String,
      enum: Object.values(BookingPaymentStatusEnum),
      default: BookingPaymentStatusEnum.PENDING,
    },
    amount: {
      type: Number,
      default: null,
    },
    currency: {
      type: String,
      trim: true,
      default: null,
    },
    paidAt: {
      type: Date,
      default: null,
    },
    refundedAt: {
      type: Date,
      default: null,
    },
  },
  {
    _id: false,
  }
);

const taxExpertBookingSchema = new mongoose.Schema<ITaxExpertBooking>(
  {
    referenceNumber: {
      type: String,
      unique: true,
      trim: true,
      required: true,
    },
    firstName: {
      type: String,
      required: true,
      trim: true,
    },
    lastName: {
      type: String,
      required: true,
      trim: true,
    },
    phone: {
      type: String,
      required: true,
    },
    email: {
      type: String,
      required: true,
    },
    city: {
      type: String,
      required: true,
      trim: true,
    },
    state: {
      type: String,
      required: true,
      trim: true,
    },
    notes: {
      type: String,
      trim: true,
      default: null,
    },
    hasAgreed: {
      type: Boolean,
      required: true,
    },
    workflow: {
      type: bookingWorkflowSchema,
      default: () => ({}),
    },
    payment: {
      type: bookingPaymentSchema,
      default: () => ({}),
    },
    userId: {
      type: mongoose.SchemaTypes.ObjectId,
      ref: "User",
      default: null,
    },
  },
  {
    timestamps: true,
    collection: "taxExpertBookings",
  }
);

taxExpertBookingSchema.plugin(toJSON);
taxExpertBookingSchema.plugin(paginate);

taxExpertBookingSchema.pre("save", async function (next) {
  if (this.isModified("workflow.status")) {
    if (this.workflow.status === BookingWorkflowStatusEnum.COMPLETED) {
      this.workflow.completedAt = new Date();
    }

    if (this.workflow.status === BookingWorkflowStatusEnum.CANCELLED) {
      this.workflow.cancelledAt = new Date();
    }
  }

  if (this.isModified("payment.status")) {
    if (this.payment.status === BookingPaymentStatusEnum.PAID) {
      this.payment.paidAt = new Date();
    }

    if (this.payment.status === BookingPaymentStatusEnum.REFUNDED) {
      this.payment.refundedAt = new Date();
    }
  }
  next();
});

const taxExpertBookingModel = mongoose.model<
  ITaxExpertBooking,
  ITaxExpertBookingModel
>("TaxExpertBooking", taxExpertBookingSchema);

type HydratedTaxExpertBooking = HydratedDocument<
  ITaxExpertBooking & ITimestamps
>;

export { taxExpertBookingModel, type HydratedTaxExpertBooking };
