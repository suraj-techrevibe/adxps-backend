import httpStatus from "http-status";

import {
  AgentActivityActionEnum,
  AgentActivityCategoryEnum,
  AgentSessionEndReasonEnum,
  LoyaltyTransactionSourceEnum,
  OtpEnum,
  TokenEnum,
} from "../lib/enums";
import * as otpService from "./otp.service";
import { ApiError } from "../utils/apiError";
import { config } from "../constants/config";
import * as userService from "./user.service";
import { authValidation } from "../validations";
import * as tokenService from "./token.service";
import { dispatchAuthEmail } from "../queues/queues";
import * as loyaltyService from "./loyalty.service";
import * as agentActivityService from "./agentActivity.service";
import * as agentSessionService from "./agentSession.service";

async function signupUser(payload: authValidation.SignupUserRequest["body"]) {
  const { referralCode, ...signupPayload } = payload;

  let referredBy: string | null = null;

  if (referralCode) {
    const referrer = await userService.getUserByReferralCode(referralCode);

    if (!referrer) {
      throw new ApiError(httpStatus.BAD_REQUEST, "Invalid referral code");
    }

    referredBy = referrer.id;
  }

  const user = await userService.createUser({
    ...signupPayload,
    referredBy,
  });


  await loyaltyService.earnLoyaltyPoints(
    user.id,
    LoyaltyTransactionSourceEnum.SIGNUP,
    user.id
  );

  const optDoc = await otpService.generateVerifyAccountOtp(user.id);
  dispatchAuthEmail("account-verification", { email: user.email, code: optDoc.code });

  return user;
}

async function sendAccountVerificationCode(
  payload: authValidation.SendAccountVerificationCodeRequest["body"]
) {
  const user = await userService.getUserByEmail(payload.email);

  if (!user) {
    throw new ApiError(httpStatus.BAD_REQUEST, "Invalid email");
  }

  if (user.isEmailVerified) {
    throw new ApiError(httpStatus.FORBIDDEN, "Account already verified");
  }

  const optDoc = await otpService.generateVerifyAccountOtp(user.id);
  dispatchAuthEmail("account-verification", { email: user.email, code: optDoc.code });

  return null;
}

async function verifyAccount(
  payload: authValidation.VerifyAccountRequest["body"]
) {
  const user = await userService.getUserByEmail(payload.email);

  if (!user) {
    throw new ApiError(httpStatus.NOT_FOUND, "No user found");
  }

  if (user.isEmailVerified) {
    throw new ApiError(httpStatus.FORBIDDEN, "Account already verified");
  }

  await otpService.verifyOtp(OtpEnum.VERIFY_ACCOUNT, payload.code, user.id);

  await userService.updateUserById(user.id, { isEmailVerified: true });

  // Resolve referrer: use stored referredBy, or fall back to referralCode passed at verification
  let referrerId: string | null = user.referredBy
    ? user.referredBy.toString()
    : null;

  if (!referrerId && payload.referralCode) {
    const referrer = await userService.getUserByReferralCode(
      payload.referralCode
    );
    if (referrer && referrer.id !== user.id) {
      referrerId = referrer.id;
      await userService.updateUserById(user.id, { referredBy: referrerId });
    }
  }

  if (referrerId) {
    const referrer = await userService.getUserById(referrerId);

    if (referrer && !referrer.isDeleted) {
      await loyaltyService.earnLoyaltyPoints(
        referrer.id,
        LoyaltyTransactionSourceEnum.REFERAL,
        user.id
      );
    }
  }

  dispatchAuthEmail("account-verified", { email: user.email });
  await otpService.deleteOtpsByUserId(OtpEnum.VERIFY_ACCOUNT, user.id);
}

async function loginUser(payload: authValidation.LoginUserRequest["body"]) {
  const user = await userService.getUserByEmail(payload.email);

  if (!user || !(await user.isPasswordMatch(payload.password))) {
    throw new ApiError(httpStatus.BAD_REQUEST, "Incorrect credentials");
  }

  if (!user.isEmailVerified) {
    throw new ApiError(httpStatus.FORBIDDEN, "Account not verified");
  }

  return user;
}

async function forgotPassword(
  payload: authValidation.ForgotPasswordRequest["body"]
) {
  const user = await userService.getUserByEmail(payload.email);

  if (!user) {
    throw new ApiError(httpStatus.NOT_FOUND, "No user found");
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
    throw new ApiError(httpStatus.NOT_FOUND, "No user found");
  }

  await otpService.verifyOtp(OtpEnum.RESET_PASSWORD, payload.code, user.id);

  await Promise.all([
    userService.updateUserById(user.id, {
      password: payload.password,
      ...(!user.isEmailVerified ? { isEmailVerified: true } : {}),
      ...(!user.isEmailVerified && user.invitationStatus === "PENDING"
        ? { invitationStatus: "ACCEPTED", invitationExpiresAt: null }
        : {}),
    }),
    otpService.deleteOtpsByUserId(OtpEnum.RESET_PASSWORD, user.id),
    tokenService.deleteTokensByUserId(TokenEnum.REFRESH, user.id),
  ]);
}

async function changePassword(
  payload: authValidation.ChangePasswordRequest["body"],
  userId: string
) {
  const user = await userService.getUserById(userId);

  if (!user) {
    throw new ApiError(httpStatus.NOT_FOUND, "No user found");
  }

  if (!(await user.isPasswordMatch(payload.currentPassword))) {
    throw new ApiError(httpStatus.BAD_REQUEST, "Current password is incorrect");
  }

  if (await user.isPasswordMatch(payload.newPassword)) {
    throw new ApiError(httpStatus.BAD_REQUEST, "New password must be different from current password");
  }

  await userService.updateUserById(user.id, {
    password: payload.newPassword,
  });

  dispatchAuthEmail("password-change", { email: user.email });

  await tokenService.deleteTokensByUserId(TokenEnum.REFRESH, user.id);
}

async function deleteAccount(userId: string) {
  const user = await userService.getUserById(userId);

  if (!user) {
    throw new ApiError(httpStatus.NOT_FOUND, "No user found");
  }

  dispatchAuthEmail("account-verified", { email: user.email });

  // Soft delete user and invalidate all tokens
  await Promise.all([
    userService.deleteUserById(userId),
    tokenService.deleteTokensByUserId(TokenEnum.REFRESH, userId),
    tokenService.deleteTokensByUserId(TokenEnum.ACCESS, userId),
  ]);
}

async function refreshToken(token: string) {
  const refreshTokenDoc = await tokenService.verifyToken(
    TokenEnum.REFRESH,
    token,
    config.jwt.secrets.auth
  );

  const payload = (await tokenService.decodeToken(
    token,
    config.jwt.secrets.auth
  )) as { sid?: string };
  const sessionId = payload?.sid;

  const user = await userService.getUserById(refreshTokenDoc.user.toString());

  if (!user) {
    throw new ApiError(
      httpStatus.FORBIDDEN,
      "No user found for the provided token"
    );
  }

  await refreshTokenDoc.deleteOne();

  if (sessionId) {
    void agentSessionService.touch(sessionId, true);
  }

  return await tokenService.generateAuthTokens(user.id, sessionId);
}

async function logoutUser(token: string) {
  const refreshTokenDoc = await tokenService.verifyToken(
    TokenEnum.REFRESH,
    token,
    config.jwt.secrets.auth
  );

  const payload = (await tokenService.decodeToken(
    token,
    config.jwt.secrets.auth
  )) as { sid?: string };
  const sessionId = payload?.sid;

  const user = await userService.getUserById(refreshTokenDoc.user.toString());

  if (!user) {
    throw new ApiError(
      httpStatus.FORBIDDEN,
      "No user found for the provided token"
    );
  }

  const result = await refreshTokenDoc.deleteOne();

  if (sessionId) {
    const session = await agentSessionService
      .end(sessionId, AgentSessionEndReasonEnum.LOGOUT)
      .catch(() => null);

    if (session) {
      const agentId = session.agent.toString();
      agentActivityService.recordSafe({
        agent: agentId,
        actor: user.id,
        actorRole: user.role,
        category: AgentActivityCategoryEnum.ACCOUNT,
        action: AgentActivityActionEnum.SESSION_ENDED,
        description: "Agent session ended",
        dedupeKey: `session:${sessionId}:ended`,
      });
      agentActivityService.recordSafe({
        agent: agentId,
        actor: user.id,
        actorRole: user.role,
        category: AgentActivityCategoryEnum.ACCOUNT,
        action: AgentActivityActionEnum.LOGOUT,
        description: "Agent logged out",
        dedupeKey: `session:${sessionId}:logout`,
      });
    }
  }

  return result;
}

export {
  signupUser,
  sendAccountVerificationCode,
  verifyAccount,
  loginUser,
  forgotPassword,
  resetPassword,
  changePassword,
  refreshToken,
  logoutUser,
};
