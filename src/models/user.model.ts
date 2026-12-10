import bcrypt from "bcryptjs";
import mongoose, { type HydratedDocument } from "mongoose";

import { roles } from "../constants/roles";
import { paginate, toJSON } from "../plugins";
import { IPaginateOptions, ITimestamps, PaginatedData } from "../lib/types";
import { UserRoleEnum } from "../lib/enums/userRole.enum";
import { AgentStatusEnum } from "../lib/enums/agentStatus.enum";

interface IUserLoyaltyPoints {
  available: number;
  expired: number;
  total: number;
}

export enum ModuleEnum {
  EVENTS = "EVENTS",
  TRAVEL = "TRAVEL",
  CONSULT = "CONSULT",
  TAXATION = "TAXATION",
}

interface IUserAddress {
  id: string;
  label: 'home' | 'work' | 'other';
  name: string;
  phone: string;
  line1: string;
  line2: string;
  city: string;
  state: string;
  zip: string;
  isDefault: boolean;
}

interface IEmergencyContact {
  name: string;
  phone: string;
  relation: string;
}

interface IAuthAttempts {
  count: number;
  expiresAt: Date;
}

interface IUser {
  name: string;
  email: string;
  phone: string;
  password: string;
  loginAttempts?: IAuthAttempts;
  otpAttempts?: IAuthAttempts;
  role: string;
  agentStatus?: AgentStatusEnum;
  managedBy?: mongoose.Types.ObjectId | null;
  agentId?: mongoose.Types.ObjectId | null;
  avatar: string;
  isEmailVerified: boolean;
  isPhoneVerified: boolean;
  invitationStatus?: "PENDING" | "ACCEPTED" | "REVOKED" | "EXPIRED" | "FAILED" | null;
  invitationSentAt?: Date;
  invitationExpiresAt?: Date;
  addresses: IUserAddress[];
  loyaltyPoints: IUserLoyaltyPoints;
  referralCode?: string;
  referredBy?: mongoose.Types.ObjectId | null;
  createdBy?: mongoose.Types.ObjectId | null;
  isAgent?: boolean;
  isDeleted?: boolean;
  deletedAt?: Date;
  createdAt?: Date;
  updatedAt?: Date;
  authorizedModules?: string[];
  language?: string;
  occupation?: string;
  servicesInterested?: string[];
  emergencyContact?: IEmergencyContact;
  communicationPreference?: string[];
  additionalInfo?: string;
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
      default: 0,
    },
    expired: {
      type: Number,
      default: 0,
    },
    total: {
      type: Number,
      default: 0,
    },
  },
  {
    _id: false,
  }
);

const authAttemptsSchema = new mongoose.Schema<IAuthAttempts>(
  { count: Number, expiresAt: Date },
  { _id: false }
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
      trim: true,
    },
    password: {
      type: String,
      required: true,
      trim: true,
      private: true,
    },
    loginAttempts: { type: authAttemptsSchema, select: false, private: true },
    otpAttempts: { type: authAttemptsSchema, select: false, private: true },
    role: {
      type: String,
      default: "USER",
    },
    agentStatus: {
      type: String,
      enum: Object.values(AgentStatusEnum),
      default: AgentStatusEnum.ACTIVE,
    },
    managedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    agentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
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
    invitationStatus: {
      type: String,
      enum: ["PENDING", "ACCEPTED", "REVOKED", "EXPIRED", "FAILED", null],
      default: null,
    },
    invitationSentAt: {
      type: Date,
      default: null,
    },
    invitationExpiresAt: {
      type: Date,
      default: null,
    },
    loyaltyPoints: {
      type: userLoyaltyPointsSchema,
      default: () => ({}),
    },
    referralCode: {
      type: String,
      trim: true,
      uppercase: true,
    },
    referredBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
      index: true,
    },
    isAgent: {
      type: Boolean,
      default: false,
      index: true,
    },
    addresses: {
      type: [
        {
          id: {
            type: String,
            required: true,
          },
          label: {
            type: String,
            enum: ['home', 'work', 'other'],
            required: true,
          },
          name: {
            type: String,
            required: true,
            trim: true,
          },
          phone: {
            type: String,
            required: true,
            trim: true,
          },
          line1: {
            type: String,
            required: true,
            trim: true,
          },
          line2: {
            type: String,
            trim: true,
            default: "",
          },
          city: {
            type: String,
            required: true,
            trim: true,
          },
          state: {
            type: String,
            required: true,
            trim: true,
          },
          zip: {
            type: String,
            required: true,
            trim: true,
          },
          isDefault: {
            type: Boolean,
            default: false,
          },
        }
      ],
      default: [],
    },
    // Soft delete fields
    isDeleted: {
      type: Boolean,
      default: false,
    },
    deletedAt: {
      type: Date,
      default: null,
    },
    language: {
      type: String,
      default: "English",
    },
    occupation: {
      type: String,
      default: "",
    },
    servicesInterested: {
      type: [String],
      default: [],
    },
    emergencyContact: {
      type: {
        name: { type: String, default: "" },
        phone: { type: String, default: "" },
        relation: { type: String, default: "" },
      },
      default: null,
    },
    communicationPreference: {
      type: [String],
      default: ["Email"],
    },
    additionalInfo: {
      type: String,
      default: "",
    },
  },
  {
    timestamps: true,
    collection: "users",
  }
);

userSchema.index(
  { referralCode: 1 },
  {
    unique: true,
    partialFilterExpression: {
      referralCode: { $type: "string" },
    },
  }
);
userSchema.index({ createdAt: -1 });
userSchema.index({ role: 1, createdAt: -1 });
userSchema.index({ agentStatus: 1, createdAt: -1 });
userSchema.index({ agentId: 1, createdAt: -1 });
userSchema.index({ createdBy: 1, role: 1, createdAt: -1 });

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
