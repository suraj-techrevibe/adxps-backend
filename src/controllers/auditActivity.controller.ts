import express from "express";
import httpStatus from "http-status";

import { auditActivityService } from "../services";
import { AuditOutcomeEnum } from "../models";
import { HydratedUser } from "../models";
import { catchAsync } from "../utils/catchAsync";
import { ApiError } from "../utils/apiError";

const getActivities = catchAsync(async (req: express.Request, res: express.Response) => {
  if (!req.user) throw new ApiError(httpStatus.UNAUTHORIZED, "User not authenticated");
  const query = req.query as Record<string, string | undefined>;
  const currentUser = req.user as HydratedUser;
  const result = await auditActivityService.queryActivities({
    actor: query.scope === "mine" ? currentUser.id : query.actor,
    module: query.module,
    action: query.action,
    outcome: query.outcome as AuditOutcomeEnum | undefined,
    from: query.from ? new Date(query.from) : undefined,
    to: query.to ? new Date(query.to) : undefined,
    page: Math.max(1, Number(query.page ?? 1)),
    limit: Math.min(100, Math.max(1, Number(query.limit ?? 25))),
  });
  res.status(httpStatus.OK).json(result);
});

export { getActivities };
