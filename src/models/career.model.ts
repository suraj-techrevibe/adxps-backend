import slugify from "slugify";
import { nanoid } from "nanoid";
import mongoose, { HydratedDocument } from "mongoose";

import {
  CareerStatusEnum,
  EmploymentTypeEnum,
  ExperienceLevelEnum,
  WorkSettingEnum,
} from "../lib/enums";
import { paginate, toJSON } from "../plugins";
import { IPaginateOptions, ITimestamps, PaginatedData } from "../lib/types";

interface ICareer {
  slug: string;
  title: string;
  summary: string;
  department: string;
  employmentType: EmploymentTypeEnum;
  experienceLevel: ExperienceLevelEnum;
  workSetting: WorkSettingEnum;
  location: string | null;
  salary: {
    min: number | null;
    max: number | null;
    currency: string | null;
    isNegotiable: boolean;
  };
  numberOfCandidate: number;
  description: string;
  qualifications: string;
  responsibilities: string;
  deadline: Date;
  status: CareerStatusEnum;
  isDeleted?: boolean;
  deletedAt?: Date;
}

interface ICareerModel extends mongoose.Model<ICareer & ITimestamps> {
  paginate: (
    filter: any,
    options: IPaginateOptions
  ) => Promise<PaginatedData<ICareer & ITimestamps & { id: string }>>;
  toJSON: (
    schema: any
  ) => Promise<PaginatedData<ICareer & ITimestamps & { id: string }>>;
}

const careerSchema = new mongoose.Schema<ICareer>(
  {
    slug: {
      type: String,
      unique: true,
      default: nanoid(10),
      trim: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    summary: {
      type: String,
      required: true,
      trim: true,
    },
    department: {
      type: String,
      required: true,
      trim: true,
    },
    employmentType: {
      type: String,
      enum: Object.values(EmploymentTypeEnum),
      required: true,
    },
    experienceLevel: {
      type: String,
      enum: Object.values(ExperienceLevelEnum),
      required: true,
    },
    workSetting: {
      type: String,
      enum: Object.values(WorkSettingEnum),
      required: true,
    },
    location: {
      type: String,
      default: null,
      trim: true,
    },
    salary: {
      type: {
        min: {
          type: Number,
          default: null,
        },
        max: {
          type: Number,
          default: null,
        },
        currency: {
          type: String,
          default: null,
          trim: true,
        },
        isNegotiable: {
          type: Boolean,
          default: true,
        },
      },
      required: true,
      _id: false,
    },
    numberOfCandidate: {
      type: Number,
      required: true,
    },
    description: {
      type: String,
      required: true,
      trim: true,
    },
    qualifications: {
      type: String,
      required: true,
      trim: true,
    },
    responsibilities: {
      type: String,
      required: true,
      trim: true,
    },
    deadline: {
      type: Date,
      required: true,
    },
    status: {
      type: String,
      enum: Object.values(CareerStatusEnum),
      default: CareerStatusEnum.DRAFT,
    },
    isDeleted: { type: Boolean, default: false },
    deletedAt: { type: Date, default: null },
  },
  {
    timestamps: true,
    collection: "careers",
  }
);

careerSchema.index({ createdAt: -1 });
careerSchema.index({ status: 1, department: 1, createdAt: -1 });
careerSchema.plugin(toJSON);
careerSchema.plugin(paginate);

careerSchema.pre("save", async function (next) {
  if (this.isModified("title")) {
    const base = slugify(this.title, {
      lower: true,
      strict: true,
      trim: true,
    });

    const randomString = nanoid(10);
    this.slug = `${base}-${randomString}`;
  }
  next();
});

const careerModel = mongoose.model<ICareer, ICareerModel>(
  "Career",
  careerSchema
);

type HydratedCareer = HydratedDocument<ICareer & ITimestamps>;

export { careerModel, type HydratedCareer };
