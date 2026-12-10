import { rateLimit } from "express-rate-limit";

import { config } from "../constants/config";

export function createRateLimiter(
  limit = config.rateLimit.maxRequests,
  windowMinutes = config.rateLimit.intervalMinutes
) {
  return rateLimit({
    windowMs: windowMinutes * 60 * 1000,
    limit,
    standardHeaders: true,
    legacyHeaders: false,
    message: { message: "Too many requests, please try again later" },
  });
}

export const defaultLimiter = createRateLimiter();
