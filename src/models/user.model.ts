import bcrypt from "bcryptjs";
import mongoose, { type HydratedDocument } from "mongoose";

import { roles } from "../constants/roles";
import { paginate, toJSON } from "../plugins";
import { IPaginateOptions, ITimestamps, PaginatedData } from "../lib/types";
import { loyaltyPointEarnings } from "../constants/loyaltyPointEarnings";
import { LoyaltyTransactionSourceEnum } from "../lib/enums";

interface IUserLoyaltyPoints {
  available: number;
  expired: number;
  total: number;
}
interface IUser {
  name: string;
  email: string;
  phone: string;
  password: string;
  role: string;
  avatar: string;
  isEmailVerified: boolean;
  isPhoneVerified: boolean;
  loyaltyPoints: IUserLoyaltyPoints;
}

interface IUserMethods {
  isPasswordMatch(password: string): Promise<boolean>;
}

export interface IUserModel
  extends mongoose.Model<IUser & ITimestamps, unknown, IUserMethods> {
  isEmailTaken(
    email: string,
    excludeUserId?: mongoose.Types.ObjectId | string
  ): Promise<boolean>;
  isPhoneTaken(
    phone: string,
    excludeUserId?: mongoose.Types.ObjectId | string
  ): Promise<boolean>;
  paginate: (
    filter: any,
    options: IPaginateOptions
  ) => Promise<PaginatedData<IUser & ITimestamps & { id: string }>>;
  toJSON: (schema: any) => Promise<IUser & ITimestamps & { id: string }>;
}

const userLoyaltyPointsSchema = new mongoose.Schema<IUserLoyaltyPoints>(
  {
    available: {
      type: Number,
      default: loyaltyPointEarnings[LoyaltyTransactionSourceEnum.SIGNUP],
    },
    expired: {
      type: Number,
      default: 0,
    },
    total: {
      type: Number,
      default: loyaltyPointEarnings[LoyaltyTransactionSourceEnum.SIGNUP],
    },
  },
  {
    _id: false,
  }
);

const userSchema = new mongoose.Schema<IUser>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
    },
    phone: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    password: {
      type: String,
      required: true,
      trim: true,
      private: true,
    },
    role: {
      type: String,
      enum: roles,
      default: "USER",
    },
    avatar: {
      type: String,
      default: "",
    },
    isEmailVerified: {
      type: Boolean,
      default: false,
    },
    isPhoneVerified: {
      type: Boolean,
      default: false,
    },
    loyaltyPoints: {
      type: userLoyaltyPointsSchema,
      default: () => ({}),
    },
  },
  {
    timestamps: true,
    collection: "users",
  }
);

userSchema.plugin(toJSON);
userSchema.plugin(paginate);

userSchema.static(
  "isEmailTaken",
  async function (email: string, excludeUserId?: string) {
    const user: IUser | null = await this.findOne({
      email,
      _id: { $ne: excludeUserId },
    });
    return !!user;
  }
);

userSchema.static(
  "isPhoneTaken",
  async function (phone: string, excludeUserId?: string) {
    const user: IUser | null = await this.findOne({
      phone,
      _id: { $ne: excludeUserId },
    });
    return !!user;
  }
);

userSchema.method(
  "isPasswordMatch",
  async function isPasswordMatch(password: string) {
    return bcrypt.compare(password, this.password);
  }
);

userSchema.pre("save", async function (next) {
  if (this.isModified("password")) {
    this.password = await bcrypt.hash(this.password, 8);
  }
  next();
});

const userModel = mongoose.model<IUser, IUserModel>("User", userSchema);

type HydratedUser = HydratedDocument<IUser & ITimestamps, IUserMethods>;

export { userModel, type HydratedUser };
