import mongoose, { HydratedDocument } from "mongoose";

import { paginate, toJSON } from "../plugins";
import { IPaginateOptions, ITimestamps, PaginatedData } from "../lib/types";

interface IEventGalleryImage {
  url: string;
  rank: number;
  isActive: boolean;
  isDeleted?: boolean;
  deletedAt?: Date;
}

interface IEventGalleryImageModel
  extends mongoose.Model<IEventGalleryImage & ITimestamps> {
  paginate: (
    filter: any,
    options: IPaginateOptions
  ) => Promise<
    PaginatedData<IEventGalleryImage & ITimestamps & { id: string }>
  >;
}

const eventGalleryImageSchema = new mongoose.Schema<IEventGalleryImage>(
  {
    url: {
      type: String,
      required: true,
      trim: true,
    },
    rank: {
      type: Number,
      default: 0,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    isDeleted: { type: Boolean, default: false },
    deletedAt: { type: Date, default: null },
  },
  {
    timestamps: true,
    collection: "event_gallery_images",
  }
);

eventGalleryImageSchema.index({ isActive: 1, rank: 1, createdAt: 1 });
eventGalleryImageSchema.plugin(toJSON);
eventGalleryImageSchema.plugin(paginate);

const eventGalleryImageModel = mongoose.model<
  IEventGalleryImage,
  IEventGalleryImageModel
>("EventGalleryImage", eventGalleryImageSchema);

type HydratedEventGalleryImage = HydratedDocument<
  IEventGalleryImage & ITimestamps
>;

export { eventGalleryImageModel, type HydratedEventGalleryImage };
