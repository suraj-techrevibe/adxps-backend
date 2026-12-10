import httpStatus from "http-status";
import * as otpGenerator from "otp-generator";
import { addMinutes, isBefore } from "date-fns";

import { otpModel } from "../models";
import { ApiError } from "../utils/apiError";
import { config } from "../constants/config";
import { OtpEnum } from "../lib/enums/otp.enum";
import { reserveAuthAttempt } from "./authAttempts.service";

function generateOtpCode(): string {
  const otpCode = otpGenerator.generate(6, {
    digits: true,
    lowerCaseAlphabets: false,
    specialChars: false,
    upperCaseAlphabets: false,
  });
  return otpCode;
}

async function saveOtp(
  type: OtpEnum,
  code: string,
  userId: string,
  expiredAt: Date
) {
  const otpDoc = await otpModel.create({
    type,
    code,
    user: userId,
    expiredAt,
  });
  return otpDoc;
}

async function generateVerifyAccountOtp(userId: string) {
  const expiredAt = addMinutes(
    new Date(),
    config.otp.verifyAccountExpirationMinutes
  );
  const otpCode = generateOtpCode();

  return await saveOtp(OtpEnum.VERIFY_ACCOUNT, otpCode, userId, expiredAt);
}

async function generateResetPasswordOtp(userId: string) {
  const expiredAt = addMinutes(
    new Date(),
    config.otp.resetPasswordExpirationMinutes
  );
  const otpCode = generateOtpCode();

  return await saveOtp(OtpEnum.RESET_PASSWORD, otpCode, userId, expiredAt);
}

async function verifyOtp(type: OtpEnum, code: string, userId: string) {
  const clearAttempts = await reserveAuthAttempt(userId, "otpAttempts");
  const otpDoc = await otpModel
    .findOne({
      type,
      user: userId,
    })
    .sort({ createdAt: -1, _id: -1 })
    .lean();

  if (!otpDoc) {
    throw new ApiError(httpStatus.NOT_FOUND, "OTP not found");
  }

  if (otpDoc.code !== code) {
    throw new ApiError(httpStatus.BAD_REQUEST, "Invalid OTP");
  }

  if (!isBefore(new Date(), otpDoc.expiredAt)) {
    throw new ApiError(httpStatus.UNAUTHORIZED, "OTP already expired");
  }

  await clearAttempts();
  return otpDoc;
}

async function deleteOtpsByUserId(type: OtpEnum, userId: string) {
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
