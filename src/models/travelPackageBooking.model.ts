import mongoose, { HydratedDocument } from "mongoose";

import { paginate, toJSON } from "../plugins";
import { IPaginateOptions, ITimestamps, PaginatedData } from "../lib/types";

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
  },
  {
    timestamps: true,
    collection: "travelPackageBookings",
  }
);

travelPackageBookingSchema.plugin(toJSON);
travelPackageBookingSchema.plugin(paginate);

const travelPackageBookingModel = mongoose.model<
  ITravelPackageBooking,
  ITravelPackageBookingModel
>("TravelPackageBooking", travelPackageBookingSchema);

type HydratedTravelPackageBooking = HydratedDocument<
  ITravelPackageBooking & ITimestamps
>;

export { travelPackageBookingModel, type HydratedTravelPackageBooking };
