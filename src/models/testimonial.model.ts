import mongoose, { HydratedDocument } from "mongoose";

import { paginate, toJSON } from "../plugins";
import { TestimonialStatusEnum } from "../lib/enums";
import { IPaginateOptions, ITimestamps, PaginatedData } from "../lib/types";

interface ITestimonial {
  quote: string;
  rating: number;
  user: {
    name: string;
    tagline: string;
    avatar: string;
  };
  siteScopes: string[];
  status: TestimonialStatusEnum;
  order: number;
  isDeleted?: boolean;
  deletedAt?: Date;
}

interface ITestimonialModel extends mongoose.Model<ITestimonial & ITimestamps> {
  paginate: (
    filter: any,
    options: IPaginateOptions
  ) => Promise<PaginatedData<ITestimonial & ITimestamps & { id: string }>>;
  toJSON: (schema: any) => Promise<void>;
}

const testimonialSchema = new mongoose.Schema<ITestimonial>(
  {
    quote: {
      type: String,
      required: true,
    },
    rating: {
      type: Number,
      required: true,
    },
    user: {
      type: {
        name: {
          type: String,
          required: true,
        },
        tagline: {
          type: String,
          required: true,
        },
        avatar: {
          type: String,
          required: true,
        },
      },
      required: true,
      _id: false,
    },
    siteScopes: {
      type: [String],
      required: true,
    },
    status: {
      type: String,
      enum: Object.values(TestimonialStatusEnum),
      default: TestimonialStatusEnum.DRAFT,
    },
    order: {
      type: Number,
      default: 0,
    },
    isDeleted: { type: Boolean, default: false },
    deletedAt: { type: Date, default: null },
  },
  {
    timestamps: true,
    collection: "testimonials",
  }
);

testimonialSchema.index({ createdAt: -1 });
testimonialSchema.index({ status: 1, order: 1, createdAt: -1 });
testimonialSchema.index({ siteScopes: 1, status: 1, order: 1 });
testimonialSchema.plugin(toJSON);
testimonialSchema.plugin(paginate);

const testimonialModel = mongoose.model<ITestimonial, ITestimonialModel>(
  "Testimonial",
  testimonialSchema
);

type HydratedTestimonial = HydratedDocument<ITestimonial & ITimestamps>;

export { testimonialModel, type HydratedTestimonial };
