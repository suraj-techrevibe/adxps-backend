import mongoose from "mongoose";
import httpStatus from "http-status";
import * as otpGenerator from "otp-generator";
import { addMinutes, isBefore } from "date-fns";

import { otpModel } from "../models";
import { ApiError } from "../utils/apiError";
import { config } from "../constants/config";
import { OtpEnum } from "../lib/enums/otp.enum";

function generateOtp(): string {
  const otpCode = otpGenerator.generate(6, {
    digits: true,
    lowerCaseAlphabets: false,
    specialChars: false,
    upperCaseAlphabets: false,
  });
  return otpCode;
}

async function saveOtp(
  code: string,
  userId: string,
  type: string,
  expires: Date
) {
  const tokenDoc = await otpModel.create({
    code,
    expires,
    type,
    user: userId,
  });
  return tokenDoc;
}

async function generateVerifyAccountOtp(userId: string) {
  const expires = addMinutes(
    new Date(),
    config.otp.verifyAccountExpirationMinutes
  );
  const verifyEmailOtp = generateOtp();

  return await saveOtp(verifyEmailOtp, userId, OtpEnum.VERIFY_ACCOUNT, expires);
}

async function generateResetPasswordOtp(userId: string) {
  const expires = addMinutes(
    new Date(),
    config.otp.resetPasswordExpirationMinutes
  );
  const resetPasswordOtp = generateOtp();

  return await saveOtp(
    resetPasswordOtp,
    userId,
    OtpEnum.RESET_PASSWORD,
    expires
  );
}

async function verifyOtp(userId: string, code: string, type: OtpEnum) {
  const [otpDoc] = await otpModel
    .find({
      user: userId,
      type,
    })
    .sort({ createdAt: -1 })
    .limit(1);

  if (!otpDoc) {
    throw new ApiError(httpStatus.NOT_FOUND, "OTP not found");
  }

  if (otpDoc.code !== code) {
    throw new ApiError(httpStatus.BAD_REQUEST, "Invalid OTP");
  }

  if (!isBefore(new Date(), otpDoc.expires)) {
    throw new ApiError(httpStatus.UNAUTHORIZED, "OTP already expired");
  }

  return otpDoc;
}

async function deleteOtpsByUserId(userId: string, type: OtpEnum) {
  return await otpModel.deleteMany({
    type,
    user: userId,
  });
}

export {
  generateVerifyAccountOtp,
  generateResetPasswordOtp,
  verifyOtp,
  deleteOtpsByUserId,
};
