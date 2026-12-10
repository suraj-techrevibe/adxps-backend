import httpStatus from "http-status";
import type { Types } from "mongoose";

import { userModel } from "../models/user.model";
import { ApiError } from "../utils/apiError";

const MAX_ATTEMPTS = 5;
const WINDOW_MS = 15 * 60 * 1000;

type AttemptField = "loginAttempts" | "otpAttempts";

export async function reserveAuthAttempt(userId: Types.ObjectId | string, field: AttemptField) {
  const now = new Date();
  const expiresAt = new Date(now.getTime() + WINDOW_MS);
  const countPath = `${field}.count`;
  const expiryPath = `${field}.expiresAt`;
  const activeWindow = { $gt: [`$${expiryPath}`, now] };

  // Claim a slot before checking the credential so concurrent requests share
  // the same account budget. The final slot starts a full lockout window.
  const updated = await userModel.findOneAndUpdate(
    {
      _id: userId,
      $or: [
        { [expiryPath]: { $exists: false } },
        { [expiryPath]: { $lte: now } },
        { [countPath]: { $lt: MAX_ATTEMPTS } },
      ],
    },
    [
      {
        $set: {
          [field]: {
            count: { $cond: [activeWindow, { $add: [`$${countPath}`, 1] }, 1] },
            expiresAt: {
              $cond: [
                { $and: [activeWindow, { $lt: [`$${countPath}`, MAX_ATTEMPTS - 1] }] },
                `$${expiryPath}`,
                expiresAt,
              ],
            },
          },
        },
      },
    ],
    { new: true, timestamps: false }
  ).select(`_id +${field}`).lean();

  const attempt = updated?.[field];
  if (!attempt) {
    throw new ApiError(httpStatus.TOO_MANY_REQUESTS, "Too many attempts. Try again in 15 minutes");
  }

  return async () => {
    // A successful check may clear its budget if a newer attempt hasn't claimed it.
    await userModel.updateOne(
      { _id: userId, [countPath]: attempt.count, [expiryPath]: attempt.expiresAt },
      { $unset: { [field]: 1 } },
      { timestamps: false }
    );
  };
}
