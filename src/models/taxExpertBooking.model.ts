import mongoose, { HydratedDocument } from "mongoose";

import { paginate, toJSON } from "../plugins";
import { IPaginateOptions, ITimestamps, PaginatedData } from "../lib/types";

interface ITaxExpertBooking {
  firstName: string;
  lastName: string;
  city: string;
  state: string;
  phone: string;
  email: string;
  notes: string | null;
  hasAgreed: boolean;
  referenceNumber: string;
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

const taxExpertBookingSchema = new mongoose.Schema<ITaxExpertBooking>(
  {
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
    referenceNumber: {
      type: String,
      required: true,
    },
  },
  {
    timestamps: true,
    collection: "taxExpertBookings",
  }
);

taxExpertBookingSchema.plugin(toJSON);
taxExpertBookingSchema.plugin(paginate);

const taxExpertBookingModel = mongoose.model<
  ITaxExpertBooking,
  ITaxExpertBookingModel
>("TaxExpertBooking", taxExpertBookingSchema);

type HydratedTaxExpertBooking = HydratedDocument<
  ITaxExpertBooking & ITimestamps
>;

export { taxExpertBookingModel, type HydratedTaxExpertBooking };
