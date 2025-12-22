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

interface ITravelPackageBooking {
  referenceNumber: string;
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
  address: string;
  packageName: string;
  duration: number;
  destinationLocation: string;
  departureDate: string;
  passengers: {
    adults: string[];
    children: string[];
    infants: string[];
  } | null;
  includeAirportPickup: boolean;
  includeHotelBooking: boolean;
  notes: string | null;
  hasAgreed: boolean;
  workflow: IBookingWorkflow;
  payment: IBookingPayment;
  userId: mongoose.Types.ObjectId | null;
}

interface ITravelPackageBookingModel
  extends mongoose.Model<ITravelPackageBooking & ITimestamps> {
  paginate: (
    filter: any,
    options: IPaginateOptions
  ) => Promise<
    PaginatedData<ITravelPackageBooking & ITimestamps & { id: string }>
  >;
  toJSON: (
    schema: any
  ) => Promise<ITravelPackageBooking & ITimestamps & { id: string }>;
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

const travelPackageBookingSchema = new mongoose.Schema<ITravelPackageBooking>(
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
    address: {
      type: String,
      trim: true,
      required: true,
    },
    packageName: {
      type: String,
      trim: true,
      required: true,
    },
    duration: {
      type: Number,
      required: true,
    },
    destinationLocation: {
      type: String,
      trim: true,
      required: true,
    },
    departureDate: {
      type: String,
      trim: true,
      required: true,
    },
    passengers: {
      type: {
        adults: {
          type: [String],
          default: [],
        },
        children: {
          type: [String],
          default: [],
        },
        infants: {
          type: [String],
          default: [],
        },
      },
      default: null,
      _id: false,
    },
    includeAirportPickup: {
      type: Boolean,
      required: true,
    },
    includeHotelBooking: {
      type: Boolean,
      required: true,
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
    collection: "travelPackageBookings",
  }
);

travelPackageBookingSchema.plugin(toJSON);
travelPackageBookingSchema.plugin(paginate);

travelPackageBookingSchema.pre("save", async function (next) {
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

const travelPackageBookingModel = mongoose.model<
  ITravelPackageBooking,
  ITravelPackageBookingModel
>("TravelPackageBooking", travelPackageBookingSchema);

type HydratedTravelPackageBooking = HydratedDocument<
  ITravelPackageBooking & ITimestamps
>;

export { travelPackageBookingModel, type HydratedTravelPackageBooking };
