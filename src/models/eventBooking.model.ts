import mongoose, { HydratedDocument } from "mongoose";

import { paginate, toJSON } from "../plugins";
import { IPaginateOptions, ITimestamps, PaginatedData } from "../lib/types";
import { EventBookingTicketStatusEnum, PaymentStatusEnum } from "../lib/enums";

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
  currency: string;
  totalAmount: number;
  totalBookingFee: number;
  tickets: IEventBookingTicket[];
  payment: {
    method: string;
    status: PaymentStatusEnum;
  };
  sessionId: string;
  paymentIntentId: string;
  expiredAt: Date;
}

interface IEventBookingModel
  extends mongoose.Model<IEventBooking & ITimestamps> {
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
      required: true,
    },
    totalAmount: {
      type: Number,
      required: true,
    },
    totalBookingFee: {
      type: Number,
      required: true,
    },
    tickets: {
      type: [eventBookingTicketSchema],
      required: true,
    },
    payment: {
      type: {
        method: {
          type: String,
          required: true,
        },
        status: {
          type: String,
          enum: Object.values(PaymentStatusEnum),
          default: PaymentStatusEnum.PENDING,
        },
      },
      required: true,
      _id: false,
    },
    sessionId: {
      type: String,
      required: true,
    },
    paymentIntentId: {
      type: String,
      required: true,
    },
    expiredAt: {
      type: Date,
      required: true,
    },
  },
  {
    timestamps: true,
    collection: "eventBookings",
  }
);

eventBookingSchema.plugin(toJSON);
eventBookingSchema.plugin(paginate);

const eventBookingModel = mongoose.model<IEventBooking, IEventBookingModel>(
  "EventBooking",
  eventBookingSchema
);

type HydratedEventBooking = HydratedDocument<IEventBooking & ITimestamps>;

export { eventBookingModel, type HydratedEventBooking };
