import mongoose, { HydratedDocument } from "mongoose";

import { paginate, toJSON } from "../plugins";
import { KirtanSaanjhUpdateStatusEnum } from "../lib/enums";
import { IPaginateOptions, ITimestamps, PaginatedData } from "../lib/types";

interface IKirtanSaanjhUpdate {
  title: string;
  body: string;
  tag: string;
  image: string | null;
  externalUrl: string | null;
  status: string;
  order: number;
  isDeleted?: boolean;
  deletedAt?: Date;
}

interface IKirtanSaanjhUpdateModel
  extends mongoose.Model<IKirtanSaanjhUpdate & ITimestamps> {
  paginate: (
    filter: any,
    options: IPaginateOptions
  ) => Promise<
    PaginatedData<IKirtanSaanjhUpdate & ITimestamps & { id: string }>
  >;
}

const kirtanSaanjhUpdateSchema = new mongoose.Schema<IKirtanSaanjhUpdate>(
  {
    title: { type: String, required: true, trim: true },
    body: { type: String, required: true, trim: true },
    tag: { type: String, required: true, trim: true },
    image: { type: String, default: null },
    externalUrl: { type: String, default: null },
    status: {
      type: String,
      enum: Object.values(KirtanSaanjhUpdateStatusEnum),
      default: KirtanSaanjhUpdateStatusEnum.PUBLISHED,
    },
    order: { type: Number, default: 0 },
    isDeleted: { type: Boolean, default: false },
    deletedAt: { type: Date, default: null },
  },
  { timestamps: true, collection: "kirtanSaanjhUpdates" }
);

kirtanSaanjhUpdateSchema.index({ status: 1, order: 1 });
kirtanSaanjhUpdateSchema.plugin(toJSON);
kirtanSaanjhUpdateSchema.plugin(paginate);

const kirtanSaanjhUpdateModel = mongoose.model<
  IKirtanSaanjhUpdate,
  IKirtanSaanjhUpdateModel
>("KirtanSaanjhUpdate", kirtanSaanjhUpdateSchema);

type HydratedKirtanSaanjhUpdate = HydratedDocument<
  IKirtanSaanjhUpdate & ITimestamps
>;

export {
  kirtanSaanjhUpdateModel,
  type HydratedKirtanSaanjhUpdate,
  type IKirtanSaanjhUpdate,
};
