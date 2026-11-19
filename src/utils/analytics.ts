import mongoose from "mongoose";
import httpStatus from "http-status";
import { Request } from "express";

import { ApiError } from "./apiError";

export const ANALYTICS_PERIODS = ["7d", "30d", "90d", "1y"] as const;
export type AnalyticsPeriod = (typeof ANALYTICS_PERIODS)[number];

export interface AnalyticsRequestQuery {
  period?: string;
  eventId?: string;
}

export interface RevenueByStatusItem {
  status: string;
  count: number;
  totalRevenue: number;
}

export interface BookingsByDayItem {
  date: string;
  count: number;
  revenue: number;
}

export interface EventSummaryItem {
  eventId: string;
  title: string;
  organizerName: string;
  paidBookings: number;
  revenue: number;
}

export interface LatestEventItem extends EventSummaryItem {
  createdAt: string;
  status: string;
}

export type EventOptionItem = EventSummaryItem;

export interface PaymentMethodItem {
  method: string;
  count: number;
}

export interface EventAnalyticsResponse {
  period: AnalyticsPeriod;
  totalBookings: number;
  paidBookings: number;
  totalRevenue: number;
  netRevenue: number;
  revenueByStatus: RevenueByStatusItem[];
  bookingsByDay: BookingsByDayItem[];
  latestEvents: LatestEventItem[];
  topRevenueEvents: EventSummaryItem[];
  paymentMethods: PaymentMethodItem[];
  eventOptions: EventOptionItem[];
}

// Helper function to get date range for analytics
export const getDateRange = (period: string) => {
  const now = new Date();
  const startDate = new Date();

  switch (period) {
    case "7d":
      startDate.setDate(now.getDate() - 7);
      break;
    case "30d":
      startDate.setDate(now.getDate() - 30);
      break;
    case "90d":
      startDate.setDate(now.getDate() - 90);
      break;
    case "1y":
      startDate.setFullYear(now.getFullYear() - 1);
      break;
    default:
      startDate.setDate(now.getDate() - 30);
  }

  return { startDate, endDate: now };
};

export const ACTIVE_BOOKING_MATCH = { isDeleted: { $ne: true } };

export const normalizePeriod = (value: unknown): AnalyticsPeriod =>
  typeof value === "string" &&
  ANALYTICS_PERIODS.includes(value as AnalyticsPeriod)
    ? (value as AnalyticsPeriod)
    : "30d";

export const normalizeEventId = (req: Request) => {
  const raw = req.query?.eventId;
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (!value || (typeof value !== "string" && typeof value !== "number")) {
    return undefined;
  }
  const id = String(value);
  if (!mongoose.isValidObjectId(id)) {
    throw new ApiError(httpStatus.BAD_REQUEST, "Invalid eventId");
  }
  return new mongoose.Types.ObjectId(id);
};
