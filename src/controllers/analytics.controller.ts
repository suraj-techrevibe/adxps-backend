import { Request, Response } from "express";
import { catchAsync } from "../utils/catchAsync";
import {
  AnalyticsRequestQuery,
  normalizeEventId,
  normalizePeriod,
} from "../utils/analytics";
import * as analyticsService from "../services/analytics.service";

export const getEventAnalytics = catchAsync(async (req: Request, res: Response) => {
  const { period: rawPeriod } = req.query as AnalyticsRequestQuery;
  const period = normalizePeriod(rawPeriod);
  const requestedEventId = normalizeEventId(req);
  const data = await analyticsService.getEventAnalytics(period, requestedEventId);
  res.json(data);
});

export const getTravelAnalytics = catchAsync(async (req: Request, res: Response) => {
  const period = normalizePeriod(
    typeof req.query.period === "string" ? req.query.period : undefined
  );
  const data = await analyticsService.getTravelAnalytics(period);
  res.json(data);
});

export const getConsultAnalytics = catchAsync(async (req: Request, res: Response) => {
  const period = normalizePeriod(
    typeof req.query.period === "string" ? req.query.period : undefined
  );
  const data = await analyticsService.getConsultAnalytics(period);
  res.json(data);
});

export const getTaxationAnalytics = catchAsync(async (req: Request, res: Response) => {
  const period = normalizePeriod(
    typeof req.query.period === "string" ? req.query.period : undefined
  );
  const data = await analyticsService.getTaxationAnalytics(period);
  res.json(data);
});

export const getDashboardAnalytics = catchAsync(async (req: Request, res: Response) => {
  const period = normalizePeriod(
    typeof req.query.period === "string" ? req.query.period : undefined
  );
  const data = await analyticsService.getDashboardAnalytics(period);
  res.json(data);
});
