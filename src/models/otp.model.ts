import mongoose, { HydratedDocument } from "mongoose";

import { OtpEnum } from "../lib/enums";
import { ITimestamps } from "../lib/types";

export interface IOtp extends mongoose.Document {
  code: string;
  expires: Date;
  type: OtpEnum;
  user: mongoose.Types.ObjectId;
}

export interface IOtpModel extends mongoose.Model<IOtp & ITimestamps> {}

const otpSchema = new mongoose.Schema<IOtp>(
  {
    code: {
      type: String,
      required: true,
    },
    user: {
      type: mongoose.SchemaTypes.ObjectId,
      ref: "User",
      required: true,
    },
    type: {
      type: String,
      enum: [OtpEnum.RESET_PASSWORD, OtpEnum.VERIFY_ACCOUNT],
      required: true,
    },
    expires: {
      type: Date,
      required: true,
    },
  },
  {
    timestamps: true,
    collection: "otps",
  }
);

const otpModel = mongoose.model<IOtp, IOtpModel>("OTP", otpSchema);

type HydratedOtp = HydratedDocument<IOtp & ITimestamps>;

export { otpModel, type HydratedOtp };
