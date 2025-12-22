import mongoose, { HydratedDocument } from "mongoose";

import {
  IBookingPayment,
  IBookingWorkflow,
  IPaginateOptions,
  ITimestamps,
  PaginatedData,
} from "../lib/types";
import {
  BookingPaymentStatusEnum,
  BookingWorkflowStatusEnum,
} from "../lib/enums";
import { paginate, toJSON } from "../plugins";

interface IConsultInstructorBooking {
  referenceNumber: string;
  appointmentType: string;
  scheduledAt: string;
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
  address: string;
  service: string;
  desiredScore: string;
  goal: string;
  classMode: string;
  notes: string | null;
  hasAgreed: boolean;
  workflow: IBookingWorkflow;
  payment: IBookingPayment;
  userId: mongoose.Types.ObjectId | null;
}

interface IConsultInstructorBookingModel
  extends mongoose.Model<IConsultInstructorBooking & ITimestamps> {
  paginate: (
    filter: any,
    options: IPaginateOptions
  ) => Promise<
    PaginatedData<IConsultInstructorBooking & ITimestamps & { id: string }>
  >;
  toJSON: (
    schema: any
  ) => Promise<IConsultInstructorBooking & ITimestamps & { id: string }>;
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

const consultInstructorBookingSchema =
  new mongoose.Schema<IConsultInstructorBooking>(
    {
      referenceNumber: {
        type: String,
        unique: true,
        trim: true,
        required: true,
      },
      appointmentType: {
        type: String,
        required: true,
        trim: true,
      },
      scheduledAt: {
        type: String,
        required: true,
        trim: true,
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
      address: {
        type: String,
        required: true,
      },
      service: {
        type: String,
        required: true,
      },
      desiredScore: {
        type: String,
        required: true,
      },
      goal: {
        type: String,
        required: true,
      },
      classMode: {
        type: String,
        required: true,
      },
      notes: {
        type: String,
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
      collection: "consultInstructorBookings",
    }
  );

consultInstructorBookingSchema.plugin(toJSON);
consultInstructorBookingSchema.plugin(paginate);

consultInstructorBookingSchema.pre("save", async function (next) {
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

const consultInstructorBookingModel = mongoose.model<
  IConsultInstructorBooking,
  IConsultInstructorBookingModel
>("ConsultInstructorBooking", consultInstructorBookingSchema);

type HydratedConsultInstructorBooking = HydratedDocument<
  IConsultInstructorBooking & ITimestamps
>;

export { consultInstructorBookingModel, type HydratedConsultInstructorBooking };
