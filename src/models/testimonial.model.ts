import mongoose, { HydratedDocument } from "mongoose";

import { paginate, toJSON } from "../plugins";
import { TestimonialStatusEnum } from "../lib/enums";
import { IPaginateOptions, ITimestamps } from "../lib/types";

interface ITestimonial {
  quote: string;
  rating: number;
  user: {
    name: string;
    role: string;
    avatar: string;
  };
  siteScopes: string[];
  status: TestimonialStatusEnum;
}

interface ITestimonialModel extends mongoose.Model<ITestimonial & ITimestamps> {
  paginate: (filter: any, options: IPaginateOptions) => Promise<void>;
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
        role: {
          type: String,
          required: true,
        },
        avatar: {
          type: String,
          required: true,
        },
      },

      required: true,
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
  },
  {
    timestamps: true,
    collection: "testimonials",
  }
);

testimonialSchema.plugin(toJSON);
testimonialSchema.plugin(paginate);

const testimonialModel = mongoose.model<ITestimonial, ITestimonialModel>(
  "Testimonial",
  testimonialSchema
);

type HydratedTestimonial = HydratedDocument<ITestimonial & ITimestamps>;

export { testimonialModel, type HydratedTestimonial };
