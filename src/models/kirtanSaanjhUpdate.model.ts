import mongoose, { HydratedDocument } from "mongoose";
import { paginate, toJSON } from "../plugins";
import { ITimestamps, IPaginateOptions, PaginatedData } from "../lib/types";

export enum KirtanSaanjhUpdateStatusEnum {
  DRAFT = "DRAFT",
  PUBLISHED = "PUBLISHED",
}

interface IKirtanSaanjhUpdate {
  title: string;
  body: string;
  tag: string;
  image: string | null;
  externalUrl: string | null;
  status: KirtanSaanjhUpdateStatusEnum;
  order: number;
}

interface IKirtanSaanjhUpdateModel
  extends mongoose.Model<IKirtanSaanjhUpdate & ITimestamps> {
  paginate: (
    filter: any,
    options: IPaginateOptions
  ) => Promise<PaginatedData<IKirtanSaanjhUpdate & ITimestamps>>;
}

const kirtanSaanjhUpdateSchema =
  new mongoose.Schema<IKirtanSaanjhUpdate & ITimestamps>(
    {
      title: { type: String, required: true, trim: true },
      body: { type: String, required: true, trim: true },
      tag: { type: String, trim: true, default: "" },
      image: { type: String, trim: true, default: null },
      externalUrl: { type: String, trim: true, default: null },
      status: {
        type: String,
        enum: Object.values(KirtanSaanjhUpdateStatusEnum),
        default: KirtanSaanjhUpdateStatusEnum.DRAFT,
      },
      order: { type: Number, default: 0 },
    },
    { timestamps: true, collection: "kirtanSaanjhUpdates" }
  );

kirtanSaanjhUpdateSchema.plugin(toJSON);
kirtanSaanjhUpdateSchema.plugin(paginate);

const kirtanSaanjhUpdateModel = mongoose.model<
  IKirtanSaanjhUpdate & ITimestamps,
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
