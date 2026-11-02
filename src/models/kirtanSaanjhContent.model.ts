import mongoose, { HydratedDocument } from "mongoose";

import { paginate, toJSON } from "../plugins";
import { KirtanSaanjhContentSectionEnum } from "../lib/enums";
import { IPaginateOptions, ITimestamps, PaginatedData } from "../lib/types";

interface IKirtanSaanjhContent {
  section: string;
  data: Record<string, unknown>;
  isDeleted?: boolean;
  deletedAt?: Date;
}

interface IKirtanSaanjhContentModel
  extends mongoose.Model<IKirtanSaanjhContent & ITimestamps> {
  paginate: (
    filter: any,
    options: IPaginateOptions
  ) => Promise<
    PaginatedData<IKirtanSaanjhContent & ITimestamps & { id: string }>
  >;
}

const kirtanSaanjhContentSchema =
  new mongoose.Schema<IKirtanSaanjhContent>(
    {
      section: {
        type: String,
        required: true,
        unique: true,
        enum: Object.values(KirtanSaanjhContentSectionEnum),
      },
      data: { type: mongoose.Schema.Types.Mixed, required: true, default: {} },
      isDeleted: { type: Boolean, default: false },
      deletedAt: { type: Date, default: null },
    },
    { timestamps: true, collection: "kirtanSaanjhContents" }
  );

kirtanSaanjhContentSchema.plugin(toJSON);
kirtanSaanjhContentSchema.plugin(paginate);

const kirtanSaanjhContentModel = mongoose.model<
  IKirtanSaanjhContent,
  IKirtanSaanjhContentModel
>("KirtanSaanjhContent", kirtanSaanjhContentSchema);

type HydratedKirtanSaanjhContent = HydratedDocument<
  IKirtanSaanjhContent & ITimestamps
>;

export {
  kirtanSaanjhContentModel,
  type HydratedKirtanSaanjhContent,
  type IKirtanSaanjhContent,
};
