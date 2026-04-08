import express from "express";
import httpStatus from "http-status";

import { referralService } from "../services";
import { catchAsync } from "../utils/catchAsync";
import { ApiError } from "../utils/apiError";
import { HydratedUser } from "../models";

const getMyReferralOverview = catchAsync(
  async (req: express.Request, res: express.Response) => {
    if (!req.user) {
      throw new ApiError(httpStatus.UNAUTHORIZED, "User not authenticated");
    }

    const result = await referralService.getMyReferralOverview(
      (req.user as HydratedUser)._id.toString()
    );

    res.status(httpStatus.OK).send(result);
  }
);

export { getMyReferralOverview };