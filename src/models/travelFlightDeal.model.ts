import mongoose, { HydratedDocument } from "mongoose";

import {
  FlightDealStatusEnum,
  TicketCategoryEnum,
  TravelTypeEnum,
} from "../lib/enums";
import { paginate, toJSON } from "../plugins";
import { IPaginateOptions, ITimestamps, PaginatedData } from "../lib/types";

interface ITravelFlightDeal {
  airlines: string;
  travelType: TravelTypeEnum;
  ticketCategory: TicketCategoryEnum;
  departureLocation: string;
  destinationLocation: string;
  departureDate: string;
  returnDate: string | null;
  price: number;
  cover: string;
  status: FlightDealStatusEnum;
  order: number;
  targetForm: string;
  isDeleted?: boolean;
  deletedAt?: Date;
}

interface ITravelFlightDealModel
  extends mongoose.Model<ITravelFlightDeal & ITimestamps> {
  paginate: (
    filter: any,
    options: IPaginateOptions
  ) => Promise<PaginatedData<ITravelFlightDeal & ITimestamps & { id: string }>>;
  toJSON: (
    schema: any
  ) => Promise<ITravelFlightDeal & ITimestamps & { id: string }>;
}

const travelFlightDealSchema = new mongoose.Schema<ITravelFlightDeal>(
  {
    airlines: {
      type: String,
      trim: true,
      required: true,
    },
    travelType: {
      type: String,
      enum: Object.values(TravelTypeEnum),
      required: true,
    },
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
    returnDate: {
      type: String,
      trim: true,
      default: null,
    },
    price: {
      type: Number,
      required: true,
    },
    cover: {
      type: String,
      trim: true,
      required: true,
    },
    status: {
      type: String,
      enum: Object.values(FlightDealStatusEnum),
      default: FlightDealStatusEnum.DRAFT,
    },
    order: {
      type: Number,
      default: 0,
    },
    targetForm: {
      type: String,
      default: "FLIGHT",
    },
    isDeleted: { type: Boolean, default: false },
    deletedAt: { type: Date, default: null },
  },
  {
    timestamps: true,
    collection: "travelFlightDeals",
  }
);

travelFlightDealSchema.index({ status: 1, travelType: 1, ticketCategory: 1, createdAt: -1 });
travelFlightDealSchema.plugin(toJSON);
travelFlightDealSchema.plugin(paginate);

const travelFlightDealModel = mongoose.model<
  ITravelFlightDeal,
  ITravelFlightDealModel
>("TravelFlightDeal", travelFlightDealSchema);

type HydratedTravelFlightDeal = HydratedDocument<
  ITravelFlightDeal & ITimestamps
>;

export { travelFlightDealModel, type HydratedTravelFlightDeal };
