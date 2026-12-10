import mongoose, { HydratedDocument } from "mongoose";

import { paginate, toJSON } from "../plugins";
import { ContentScopeEnum } from "../lib/enums";
import { IPaginateOptions, ITimestamps, PaginatedData } from "../lib/types";

interface IFAQ {
  scope: ContentScopeEnum;
  legacyId: string;
  question: string;
  answer: string;
  sortOrder: number;
  isPublished: boolean;
  isDeleted?: boolean;
  deletedAt?: Date;
}

interface IFAQModel extends mongoose.Model<IFAQ & ITimestamps> {
  paginate: (
    filter: any,
    options: IPaginateOptions
  ) => Promise<PaginatedData<IFAQ & ITimestamps & { id: string }>>;
}

const faqSchema = new mongoose.Schema<IFAQ>(
  {
    scope: {
      type: String,
      required: true,
      enum: Object.values(ContentScopeEnum),
    },
    legacyId: { type: String, required: true, trim: true },
    question: { type: String, required: true, trim: true },
    answer: { type: String, required: true, trim: true },
    sortOrder: { type: Number, required: true, default: 0 },
    isPublished: { type: Boolean, default: true },
    isDeleted: { type: Boolean, default: false },
    deletedAt: { type: Date, default: null },
  },
  { timestamps: true, collection: "faqs" }
);

faqSchema.index(
  { scope: 1, legacyId: 1, isDeleted: 1 },
  { unique: true, partialFilterExpression: { isDeleted: false } }
);
faqSchema.index({ scope: 1, sortOrder: 1, isPublished: 1 });
faqSchema.index({ isPublished: 1, sortOrder: 1, createdAt: 1 });
faqSchema.plugin(toJSON);
faqSchema.plugin(paginate);

const faqModel = mongoose.model<IFAQ, IFAQModel>("FAQ", faqSchema);
type HydratedFAQ = HydratedDocument<IFAQ & ITimestamps>;

export { faqModel, type HydratedFAQ, type IFAQ };
