import mongoose, { HydratedDocument } from "mongoose";

import { paginate, toJSON } from "../plugins";
import { ContentScopeEnum, SiteContentTypeEnum } from "../lib/enums";
import { IPaginateOptions, ITimestamps, PaginatedData } from "../lib/types";

interface ISiteContent {
  scope: string;
  type: string;
  title: string;
  slug: string;
  body: string;
  effectiveDate?: string;
  isPublished: boolean;
  isDeleted?: boolean;
  deletedAt?: Date;
}

interface ISiteContentModel
  extends mongoose.Model<ISiteContent & ITimestamps> {
  paginate: (
    filter: any,
    options: IPaginateOptions
  ) => Promise<
    PaginatedData<ISiteContent & ITimestamps & { id: string }>
  >;
}

const siteContentSchema = new mongoose.Schema<ISiteContent>(
  {
    scope: {
      type: String,
      required: true,
      enum: Object.values(ContentScopeEnum),
    },
    type: {
      type: String,
      required: true,
      enum: Object.values(SiteContentTypeEnum),
    },
    title: { type: String, required: true, trim: true },
    slug: { type: String, required: true, trim: true, lowercase: true },
    body: { type: String, required: true, default: "" },
    effectiveDate: { type: Date },
    isPublished: { type: Boolean, default: true },
    isDeleted: { type: Boolean, default: false },
    deletedAt: { type: Date, default: null },
  },
  { timestamps: true, collection: "siteContents" }
);

siteContentSchema.index(
  { scope: 1, type: 1, isDeleted: 1 },
  { unique: true, partialFilterExpression: { isDeleted: false } }
);
siteContentSchema.index({ scope: 1, isPublished: 1, createdAt: -1 });

siteContentSchema.plugin(toJSON);
siteContentSchema.plugin(paginate);

const siteContentModel = mongoose.model<ISiteContent, ISiteContentModel>(
  "SiteContent",
  siteContentSchema
);

type HydratedSiteContent = HydratedDocument<ISiteContent & ITimestamps>;

export { siteContentModel, type HydratedSiteContent, type ISiteContent };
