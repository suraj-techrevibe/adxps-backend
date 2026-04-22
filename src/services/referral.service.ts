import httpStatus from "http-status";

import { config } from "../constants/config";
import { userModel } from "../models";
import { ApiError } from "../utils/apiError";
import * as userService from "./user.service";

async function getMyReferralOverview(userId: string) {
  const user = await userService.getUserById(userId);

  if (!user) {
    throw new ApiError(httpStatus.NOT_FOUND, "User not found");
  }

  const referralCode = await userService.ensureUserReferralCode(user.id);

  const baseAuthUrl = config.clientDomains.auth.replace(/\/+$/, "");
  const shareLink = `${baseAuthUrl}/signup?referralCode=${encodeURIComponent(referralCode)}`;

  const [totalReferredUsers, verifiedReferredUsers] = await Promise.all([
    userModel.countDocuments({
      referredBy: user.id,
      isDeleted: { $ne: true },
    }),
    userModel.countDocuments({
      referredBy: user.id,
      isDeleted: { $ne: true },
      isEmailVerified: true,
    }),
  ]);

  return {
    referralCode,
    shareLink,
    summary: {
      totalReferredUsers,
      verifiedReferredUsers,
      pendingReferredUsers: Math.max(
        totalReferredUsers - verifiedReferredUsers,
        0
      ),
    },
  };
}

export { getMyReferralOverview };