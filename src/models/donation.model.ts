import mongoose, { HydratedDocument } from "mongoose";

import { paginate, toJSON } from "../plugins";
import { IPaginateOptions, ITimestamps, PaginatedData } from "../lib/types";

interface IDonation {
  amount: number;
  currency: string;
  donor: {
    name: string;
    email: string;
    phone: string;
  };
  eventSlug: string | null;
  eventId: mongoose.Types.ObjectId | null;
  sessionId: string | null;
  paymentIntentId: string | null;
  paymentStatus: string;
  message: string | null;
  ticketVariant: string | null;
  expiredAt: Date;
}

interface IDonationModel
  extends mongoose.Model<IDonation & ITimestamps> {
  paginate: (
    filter: any,
    options: IPaginateOptions
  ) => Promise<PaginatedData<IDonation & ITimestamps & { id: string }>>;
  toJSON: (
    schema: any
  ) => Promise<IDonation & ITimestamps & { id: string }>;
}

const donationSchema = new mongoose.Schema<IDonation>(
  {
    amount: {
      type: Number,
      required: true,
      min: 0,
    },
    currency: {
      type: String,
      required: true,
      trim: true,
    },
    donor: {
      type: {
        name: {
          type: String,
          trim: true,
          default: null,
        },
        email: {
          type: String,
          trim: true,
          default: null,
        },
        phone: {
          type: String,
          trim: true,
          default: null,
        },
      },
      default: {},
      _id: false,
    },
    eventSlug: {
      type: String,
      default: null,
      trim: true,
    },
    eventId: {
      type: mongoose.SchemaTypes.ObjectId,
      ref: "Event",
      default: null,
    },
    sessionId: {
      type: String,
      default: null,
    },
    paymentIntentId: {
      type: String,
      default: null,
    },
    paymentStatus: {
      type: String,
      default: "PENDING",
    },
    message: {
      type: String,
      default: null,
      trim: true,
    },
    ticketVariant: {
      type: String,
      default: null,
      trim: true,
    },
    expiredAt: {
      type: Date,
      required: true,
    },
  },
  {
    timestamps: true,
    collection: "donations",
  }
);

donationSchema.plugin(toJSON);
donationSchema.plugin(paginate);

const donationModel = mongoose.model<IDonation, IDonationModel>(
  "Donation",
  donationSchema
);

type HydratedDonation = HydratedDocument<IDonation & ITimestamps>;

export { donationModel, type HydratedDonation };
