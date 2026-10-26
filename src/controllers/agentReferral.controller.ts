import express from "express";
import httpStatus from "http-status";

import { agentReferralService } from "../services";
import { HydratedUser } from "../models";
import { catchAsync } from "../utils/catchAsync";
import { ApiError } from "../utils/apiError";

const createReferral = catchAsync(async (req: express.Request, res: express.Response) => {
  if (!req.user) throw new ApiError(httpStatus.UNAUTHORIZED, "User not authenticated");
  const referral = await agentReferralService.createReferral((req.user as HydratedUser).id, req.body);
  res.status(httpStatus.CREATED).json({ data: referral, message: req.body.source === "INVITE" ? "Referral invitation sent" : "Referral added successfully" });
});

const getMyReferrals = catchAsync(async (req: express.Request, res: express.Response) => {
  if (!req.user) throw new ApiError(httpStatus.UNAUTHORIZED, "User not authenticated");
  const result = await agentReferralService.getMyReferrals(
    (req.user as HydratedUser).id,
    Number(req.query.page ?? 1),
    Number(req.query.limit ?? 20)
  );
  res.status(httpStatus.OK).json(result);
});

export { createReferral, getMyReferrals };
