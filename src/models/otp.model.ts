import mongoose, { HydratedDocument } from "mongoose";

import { OtpEnum } from "../lib/enums";
import { ITimestamps } from "../lib/types";

interface IOtp {
  type: OtpEnum;
  code: string;
  user: mongoose.Types.ObjectId;
  expiredAt: Date;
}

type IOtpModel = mongoose.Model<IOtp & ITimestamps>;

const otpSchema = new mongoose.Schema<IOtp>(
  {
    type: {
      type: String,
      enum: [OtpEnum.RESET_PASSWORD, OtpEnum.VERIFY_ACCOUNT],
      required: true,
    },
    code: {
      type: String,
      required: true,
    },
    user: {
      type: mongoose.SchemaTypes.ObjectId,
      ref: "User",
      required: true,
    },
    expiredAt: {
      type: Date,
      required: true,
    },
  },
  {
    timestamps: true,
    collection: "otps",
  }
);

otpSchema.index({ user: 1, type: 1, createdAt: -1 });
otpSchema.index({ expiredAt: 1 }, { expireAfterSeconds: 0 });

const otpModel = mongoose.model<IOtp, IOtpModel>("OTP", otpSchema);

type HydratedOtp = HydratedDocument<IOtp & ITimestamps>;

export { otpModel, type HydratedOtp };
