import httpStatus from "http-status";

import * as otpService from "./otp.service";
import { ApiError } from "../utils/apiError";
import * as userService from "./user.service";
import { authValidation } from "../validations";
import * as tokenService from "./token.service";
import { OtpEnum, TokenEnum } from "../lib/enums";

async function sendAccountVerificationCode(
  payload: authValidation.SendAccountVerificationCodeRequest["body"]
) {
  const user = await userService.getUserByEmail(payload.email);

  if (!user) {
    throw new ApiError(httpStatus.UNAUTHORIZED, "Invalid email");
  }

  if (user.isEmailVerified) {
    throw new ApiError(httpStatus.FORBIDDEN, "Account already verified");
  }

  const optDoc = await otpService.generateVerifyAccountOtp(user.id);
  return {
    email: user.email,
    code: optDoc.code,
  };
}

async function verifyAccount(
  payload: authValidation.VerifyAccountRequest["body"]
) {
  const user = await userService.getUserByEmail(payload.email);

  if (!user) {
    throw new ApiError(httpStatus.NOT_FOUND, "User not found");
  }

  if (user.isEmailVerified) {
    throw new ApiError(httpStatus.FORBIDDEN, "Account already verified");
  }

  await otpService.verifyOtp(user.id, payload.code, OtpEnum.VERIFY_ACCOUNT);

  await Promise.all([
    userService.updateUserById(user.id, { isEmailVerified: true }),
    otpService.deleteOtpsByUserId(user.id, OtpEnum.VERIFY_ACCOUNT),
  ]);
}

async function loginUser(payload: authValidation.LoginUserRequest["body"]) {
  const user = await userService.getUserByEmail(payload.email);

  if (!user || !(await user.isPasswordMatch(payload.password))) {
    throw new ApiError(httpStatus.UNAUTHORIZED, "Incorrect credentials");
  }

  if (!user.isEmailVerified) {
    throw new ApiError(httpStatus.FORBIDDEN, "Account not verified");
  }

  return user;
}

async function refreshToken(
  payload: authValidation.RefreshTokenRequest["body"]
) {
  const refreshTokenDoc = await tokenService.verifyToken(
    payload.refreshToken,
    TokenEnum.REFRESH
  );

  const user = await userService.getUserById(refreshTokenDoc.user.toString());

  if (!user) {
    throw new ApiError(
      httpStatus.FORBIDDEN,
      "No user found for the provided token"
    );
  }

  await refreshTokenDoc.deleteOne();
  return await tokenService.generateAuthTokens(user.id);
}

async function forgotPassword(
  payload: authValidation.ForgotPasswordRequest["body"]
) {
  const user = await userService.getUserByEmail(payload.email);

  if (!user) {
    throw new ApiError(httpStatus.NOT_FOUND, "User not found");
  }

  const otpDoc = await otpService.generateResetPasswordOtp(user.id);
  return {
    email: user.email,
    code: otpDoc.code,
  };
}

async function resetPassword(
  payload: authValidation.ResetPasswordRequest["body"]
) {
  const user = await userService.getUserByEmail(payload.email);

  if (!user) {
    throw new ApiError(httpStatus.NOT_FOUND, "User not found");
  }

  await otpService.verifyOtp(user.id, payload.code, OtpEnum.RESET_PASSWORD);

  // TODO: check whether the new password is same as old password or not.

  await Promise.all([
    userService.updateUserById(user.id, {
      password: payload.password,
    }),
    otpService.deleteOtpsByUserId(user.id, OtpEnum.RESET_PASSWORD),
    tokenService.deleteTokensByUserId(user.id, TokenEnum.REFRESH),
  ]);
}

export {
  sendAccountVerificationCode,
  verifyAccount,
  loginUser,
  refreshToken,
  forgotPassword,
  resetPassword,
};
