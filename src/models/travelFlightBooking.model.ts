import mongoose, { HydratedDocument } from "mongoose";

import {
  BookingPaymentStatusEnum,
  BookingWorkflowStatusEnum,
  TicketCategoryEnum,
  TravelTypeEnum,
} from "../lib/enums";
import {
  IBookingPayment,
  IBookingWorkflow,
  IPaginateOptions,
  ITimestamps,
  PaginatedData,
} from "../lib/types";
import { paginate, toJSON } from "../plugins";

interface ITravelPassengerGroup {
  adults: string[];
  children: string[];
  infants: string[];
}

interface ITravelFlightSegment {
  ticketCategory: TicketCategoryEnum;
  departureLocation: string;
  destinationLocation: string;
  departureDate: string;
  passengers: ITravelPassengerGroup | null;
}

interface ITravelFlightDeal {
  id: mongoose.Types.ObjectId;
  airlines: string;
  departureDate: string;
  returnDate: string | null;
  price: number;
}

interface ITravelFlightBooking {
  referenceNumber: string;
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
  travelType: TravelTypeEnum;
  segments: ITravelFlightSegment[];
  returnDate: string | null;
  deal: ITravelFlightDeal | null;
  notes: string | null;
  hasAgreed: boolean;
  workflow: IBookingWorkflow;
  payment: IBookingPayment;
  userId: mongoose.Types.ObjectId | null;
}

interface ITravelFlightBookingModel
  extends mongoose.Model<ITravelFlightBooking & ITimestamps> {
  paginate: (
    filter: any,
    options: IPaginateOptions
  ) => Promise<
    PaginatedData<ITravelFlightBooking & ITimestamps & { id: string }>
  >;
  toJSON: (
    schema: any
  ) => Promise<ITravelFlightBooking & ITimestamps & { id: string }>;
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

const travelFlightSegmentSchema = new mongoose.Schema<ITravelFlightSegment>(
  {
    ticketCategory: {
      type: String,
      enum: Object.values(TicketCategoryEnum),
      required: true,
    },
    departureLocation: {
      type: String,
      trim: true,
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
  },
  {
    _id: false,
  }
);

const travelFlightDealSchema = new mongoose.Schema<ITravelFlightDeal>(
  {
    id: {
      type: mongoose.SchemaTypes.ObjectId,
      ref: "TravelFlightDeal",
      required: true,
    },
    airlines: {
      type: String,
      trim: true,
      required: true,
    },
    departureDate: {
      type: String,
      trim: true,
      required: true,
    },
    returnDate: {
      type: String,
      trim: true,
      default: null,
    },
    price: {
      type: Number,
      required: true,
    },
  },
  { _id: false }
);

const travelFlightBookingSchema = new mongoose.Schema<ITravelFlightBooking>(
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
    travelType: {
      type: String,
      enum: Object.values(TravelTypeEnum),
      required: true,
    },
    segments: {
      type: [travelFlightSegmentSchema],
      required: true,
    },
    returnDate: {
      type: String,
      trim: true,
      default: null,
    },
    deal: {
      type: travelFlightDealSchema,
      default: null,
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
    collection: "travelFlightBookings",
  }
);

travelFlightBookingSchema.plugin(toJSON);
travelFlightBookingSchema.plugin(paginate);

travelFlightBookingSchema.pre("save", async function (next) {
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

const travelFlightBookingModel = mongoose.model<
  ITravelFlightBooking,
  ITravelFlightBookingModel
>("TravelFlightBooking", travelFlightBookingSchema);

type HydratedTravelFlightBooking = HydratedDocument<
  ITravelFlightBooking & ITimestamps
>;

export { travelFlightBookingModel, type HydratedTravelFlightBooking };
