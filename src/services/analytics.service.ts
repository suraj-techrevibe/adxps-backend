import type mongoose from "mongoose";
import { eventBookingModel } from "../models/eventBooking.model";
import { eventModel } from "../models/event.model";
import {
  EventBookingPaymentStatusEnum,
  BookingPaymentStatusEnum,
} from "../lib/enums";
import { travelFlightBookingModel } from "../models/travelFlightBooking.model";
import { travelPackageBookingModel } from "../models/travelPackageBooking.model";
import { consultAppointmentBookingModel } from "../models/consultAppointmentBooking.model";
import { consultInstructorBookingModel } from "../models/consultInstrutorBooking.model";
import { taxExpertBookingModel } from "../models/taxExpertBooking.model";
import { taxFilingModel } from "../models/taxFiling.model";
import {
  ANALYTICS_PERIODS,
  AnalyticsPeriod,
  RevenueByStatusItem,
  BookingsByDayItem,
  EventSummaryItem,
  LatestEventItem,
  EventOptionItem,
  PaymentMethodItem,
  EventAnalyticsResponse,
  ACTIVE_BOOKING_MATCH,
  getDateRange,
} from "../utils/analytics";
import { getOrSetCache } from "../utils/cache";

const ANALYTICS_CACHE_TTL_SECONDS = 300;

export async function getEventAnalytics(
  period: AnalyticsPeriod,
  requestedEventId?: mongoose.Types.ObjectId
): Promise<EventAnalyticsResponse> {
  const cacheKey = `analytics:events:${period}:${requestedEventId?.toString() ?? "all"}`;
  return getOrSetCache(
    cacheKey,
    async () => {
  const { startDate, endDate } = getDateRange(period);

  const externalEventIds = await eventModel.distinct("_id", {
    isExternalEvent: true,
  });

  const dateMatch = {
    createdAt: { $gte: startDate, $lte: endDate },
    ...ACTIVE_BOOKING_MATCH,
    ...(externalEventIds.length ? { eventId: { $nin: externalEventIds } } : {}),
  };

  const paidDateMatch = {
    ...dateMatch,
    "payment.status": EventBookingPaymentStatusEnum.PAID,
  };

  const eventFilter = requestedEventId ? { eventId: requestedEventId } : {};

  // Total bookings: all statuses, paid/unpaid and all currencies, excludes deleted bookings, scoped to selected event when set
  const totalBookings = await eventBookingModel.countDocuments({
    ...dateMatch,
    ...eventFilter,
  });

  // Revenue KPIs: paid bookings only, scoped to selected event when set
  const revenueKpis = await eventBookingModel.aggregate([
    { $match: { ...paidDateMatch, ...eventFilter } },
    {
      $group: {
        _id: null,
        paidBookings: { $sum: 1 },
        totalRevenue: { $sum: { $ifNull: ["$totalAmount", 0] } },
        netRevenue: { $sum: { $ifNull: ["$netAmount", 0] } },
      },
    },
  ]);
  const paidBookings = revenueKpis[0]?.paidBookings ?? 0;
  const totalRevenue = revenueKpis[0]?.totalRevenue ?? 0;
  const netRevenue = revenueKpis[0]?.netRevenue ?? 0;

  // Revenue by status: booking counts retain all statuses, revenue is paid only, scoped to selected event when set
  const revenueByStatus = await eventBookingModel.aggregate([
    { $match: { ...dateMatch, ...eventFilter } },
    {
      $group: {
        _id: { $ifNull: ["$payment.status", "UNKNOWN"] },
        count: { $sum: 1 },
        totalRevenue: {
          $sum: {
            $cond: [
              {
                $eq: ["$payment.status", EventBookingPaymentStatusEnum.PAID],
              },
              { $ifNull: ["$totalAmount", 0] },
              0,
            ],
          },
        },
      },
    },
    { $sort: { count: -1 } },
  ]);

  // Bookings by day: counts all statuses, revenue is paid only, scoped to selected event when set
  const bookingsByDay = await eventBookingModel.aggregate([
    { $match: { ...dateMatch, ...eventFilter } },
    {
      $group: {
        _id: {
          $dateToString: { format: "%Y-%m-%d", date: "$createdAt" },
        },
        count: { $sum: 1 },
        revenue: {
          $sum: {
            $cond: [
              {
                $eq: ["$payment.status", EventBookingPaymentStatusEnum.PAID],
              },
              { $ifNull: ["$totalAmount", 0] },
              0,
            ],
          },
        },
      },
    },
    { $sort: { _id: 1 } },
  ]);

  // Top revenue events: paid bookings only, limited to ten highest-revenue events, scoped to selected event when set
  const topRevenueEvents = await eventBookingModel.aggregate([
    { $match: { ...paidDateMatch, ...eventFilter } },
    {
      $group: {
        _id: "$eventId",
        paidBookings: { $sum: 1 },
        revenue: { $sum: { $ifNull: ["$totalAmount", 0] } },
      },
    },
    { $sort: { revenue: -1 } },
    { $limit: 10 },
    {
      $lookup: {
        from: eventModel.collection.name,
        let: { eventId: "$_id" },
        pipeline: [
          {
            $match: {
              $expr: { $eq: ["$_id", "$$eventId"] },
              isDeleted: { $ne: true },
            },
          },
        ],
        as: "event",
      },
    },
    { $set: { event: { $arrayElemAt: ["$event", 0] } } },
    { $match: { "event.isExternalEvent": { $ne: true } } },
    {
      $project: {
        _id: 0,
        eventId: { $toString: "$_id" },
        title: { $ifNull: ["$event.title", "Deleted or unavailable event"] },
        organizerName: {
          $ifNull: ["$event.organizer.name", "Unknown organizer"],
        },
        paidBookings: 1,
        revenue: 1,
      },
    },
  ]);

  // Latest five non-deleted events, independent of period/event selection
  const latestEvents = await eventModel.aggregate([
    { $match: { isDeleted: { $ne: true }, isExternalEvent: { $ne: true } } },
    { $sort: { createdAt: -1 } },
    { $limit: 5 },
    {
      $lookup: {
        from: eventBookingModel.collection.name,
        let: { eventId: "$_id", startDate, endDate },
        pipeline: [
          {
            $match: {
              $expr: {
                $and: [
                  { $eq: ["$eventId", "$$eventId"] },
                  { $gte: ["$createdAt", startDate] },
                  { $lte: ["$createdAt", endDate] },
                ],
              },
              isDeleted: { $ne: true },
              "payment.status": EventBookingPaymentStatusEnum.PAID,
            },
          },
          {
            $group: {
              _id: null,
              paidBookings: { $sum: 1 },
              revenue: { $sum: { $ifNull: ["$totalAmount", 0] } },
            },
          },
        ],
        as: "bookingAnalytics",
      },
    },
    {
      $set: {
        bookingAnalytics: { $ifNull: [{ $arrayElemAt: ["$bookingAnalytics", 0] }, { paidBookings: 0, revenue: 0 }] },
      },
    },
    {
      $project: {
        _id: 0,
        eventId: { $toString: "$_id" },
        title: 1,
        organizerName: { $ifNull: ["$organizer.name", "Unknown organizer"] },
        createdAt: { $toString: "$createdAt" },
        status: { $ifNull: ["$status", "UNKNOWN"] },
        paidBookings: "$bookingAnalytics.paidBookings",
        revenue: "$bookingAnalytics.revenue",
      },
    },
  ]);

  // Event options: derived from latest-five event identities for the selector
  const eventOptions: EventOptionItem[] = (latestEvents as LatestEventItem[]).map(
    (event) => ({
      eventId: event.eventId,
      title: event.title,
      organizerName: event.organizerName,
      paidBookings: event.paidBookings,
      revenue: event.revenue,
    })
  );

  // Payment method distribution: scoped to selected event when set
  const paymentMethods = await eventBookingModel.aggregate([
    {
      $match: {
        ...dateMatch,
        "payment.method": { $exists: true, $nin: [null, ""] },
        ...eventFilter,
      },
    },
    {
      $group: {
        _id: { $ifNull: ["$payment.method", "UNKNOWN"] },
        count: { $sum: 1 },
      },
    },
    { $sort: { count: -1 } },
  ]);

  const response: EventAnalyticsResponse = {
    period,
    totalBookings,
    paidBookings,
    totalRevenue,
    netRevenue,
    revenueByStatus: revenueByStatus.map((item) => ({
      status: item._id as string,
      count: item.count as number,
      totalRevenue: item.totalRevenue as number,
    })),
    bookingsByDay: bookingsByDay.map((item) => ({
      date: item._id as string,
      count: item.count as number,
      revenue: item.revenue as number,
    })),
    latestEvents: latestEvents as LatestEventItem[],
    topRevenueEvents: topRevenueEvents as EventSummaryItem[],
    paymentMethods: paymentMethods.map((item) => ({
      method: item._id as string,
      count: item.count as number,
    })),
    eventOptions: eventOptions as EventOptionItem[],
  };

      return response;
    },
    ANALYTICS_CACHE_TTL_SECONDS
  );
}

export async function getTravelAnalytics(period = "30d") {
  const cacheKey = `analytics:travel:${period}`;
  return getOrSetCache(
    cacheKey,
    async () => {
  const { startDate, endDate } = getDateRange(period as string);

  // Flight bookings analytics (revenue counts paid bookings only)
  const flightBookings = await travelFlightBookingModel.aggregate([
    {
      $match: {
        createdAt: { $gte: startDate, $lte: endDate },
        isDeleted: { $ne: true },
      }
    },
    {
      $group: {
        _id: '$travelType',
        count: { $sum: 1 },
        revenue: {
          $sum: {
            $cond: [
              { $eq: ["$payment.status", BookingPaymentStatusEnum.PAID] },
              { $ifNull: ["$payment.amount", 0] },
              0,
            ],
          },
        },
      }
    }
  ]);

  // Package bookings analytics (revenue counts paid bookings only)
  const packageBookings = await travelPackageBookingModel.aggregate([
    {
      $match: {
        createdAt: { $gte: startDate, $lte: endDate },
        isDeleted: { $ne: true },
      }
    },
    {
      $group: {
        _id: '$destinationLocation',
        count: { $sum: 1 },
        revenue: {
          $sum: {
            $cond: [
              { $eq: ["$payment.status", BookingPaymentStatusEnum.PAID] },
              { $ifNull: ["$payment.amount", 0] },
              0,
            ],
          },
        },
      }
    },
    {
      $sort: { count: -1 }
    },
    {
      $limit: 10
    }
  ]);

  // Travel bookings by day
  const travelBookingsByDay = await travelFlightBookingModel.aggregate([
    {
      $match: {
        createdAt: { $gte: startDate, $lte: endDate },
        isDeleted: { $ne: true },
      }
    },
    {
      $group: {
        _id: {
          year: { $year: '$createdAt' },
          month: { $month: '$createdAt' },
          day: { $dayOfMonth: '$createdAt' }
        },
        flightCount: { $sum: 1 },
        flightRevenue: { $sum: '$payment.amount' }
      }
    }
  ]);

  const packageBookingsByDay = await travelPackageBookingModel.aggregate([
    {
      $match: {
        createdAt: { $gte: startDate, $lte: endDate },
        isDeleted: { $ne: true },
      }
    },
    {
      $group: {
        _id: {
          year: { $year: '$createdAt' },
          month: { $month: '$createdAt' },
          day: { $dayOfMonth: '$createdAt' }
        },
        packageCount: { $sum: 1 },
        packageRevenue: { $sum: '$payment.amount' }
      }
    }
  ]);

  // Payment status distribution
  const flightPaymentStatus = await travelFlightBookingModel.aggregate([
    {
      $match: {
        createdAt: { $gte: startDate, $lte: endDate },
        isDeleted: { $ne: true },
      }
    },
    {
      $group: {
        _id: '$payment.status',
        count: { $sum: 1 }
      }
    }
  ]);

  const packagePaymentStatus = await travelPackageBookingModel.aggregate([
    {
      $match: {
        createdAt: { $gte: startDate, $lte: endDate },
        isDeleted: { $ne: true },
      }
    },
    {
      $group: {
        _id: '$payment.status',
        count: { $sum: 1 }
      }
    }
  ]);

  return ({
    period,
    flightBookings,
    packageBookings,
    travelBookingsByDay,
    packageBookingsByDay,
    flightPaymentStatus,
    packagePaymentStatus
  });
    },
    ANALYTICS_CACHE_TTL_SECONDS
  );
}

export async function getConsultAnalytics(period = "30d") {
  const cacheKey = `analytics:consult:${period}`;
  return getOrSetCache(
    cacheKey,
    async () => {
  const { startDate, endDate } = getDateRange(period as string);

  // Appointment bookings analytics
  const appointmentBookings = await consultAppointmentBookingModel.aggregate([
    {
      $match: {
        createdAt: { $gte: startDate, $lte: endDate },
        isDeleted: { $ne: true },
      }
    },
    {
      $group: {
        _id: '$appointmentType',
        count: { $sum: 1 }
      }
    }
  ]);

  // Instructor bookings analytics
  const instructorBookings = await consultInstructorBookingModel.aggregate([
    {
      $match: {
        createdAt: { $gte: startDate, $lte: endDate },
        isDeleted: { $ne: true },
      }
    },
    {
      $group: {
        _id: '$appointmentType',
        count: { $sum: 1 }
      }
    }
  ]);

  // Service distribution
  const appointmentServices = await consultAppointmentBookingModel.aggregate([
    {
      $match: {
        createdAt: { $gte: startDate, $lte: endDate },
        isDeleted: { $ne: true },
      }
    },
    {
      $group: {
        _id: '$service',
        count: { $sum: 1 }
      }
    },
    {
      $sort: { count: -1 }
    },
    {
      $limit: 10
    }
  ]);

  const instructorServices = await consultInstructorBookingModel.aggregate([
    {
      $match: {
        createdAt: { $gte: startDate, $lte: endDate },
        isDeleted: { $ne: true },
      }
    },
    {
      $group: {
        _id: '$service',
        count: { $sum: 1 }
      }
    },
    {
      $sort: { count: -1 }
    },
    {
      $limit: 10
    }
  ]);

  // Consult bookings by day
  const appointmentBookingsByDay = await consultAppointmentBookingModel.aggregate([
    {
      $match: {
        createdAt: { $gte: startDate, $lte: endDate },
        isDeleted: { $ne: true },
      }
    },
    {
      $group: {
        _id: {
          year: { $year: '$createdAt' },
          month: { $month: '$createdAt' },
          day: { $dayOfMonth: '$createdAt' }
        },
        appointmentCount: { $sum: 1 }
      }
    }
  ]);

  const instructorBookingsByDay = await consultInstructorBookingModel.aggregate([
    {
      $match: {
        createdAt: { $gte: startDate, $lte: endDate },
        isDeleted: { $ne: true },
      }
    },
    {
      $group: {
        _id: {
          year: { $year: '$createdAt' },
          month: { $month: '$createdAt' },
          day: { $dayOfMonth: '$createdAt' }
        },
        instructorCount: { $sum: 1 }
      }
    }
  ]);

  // Payment status distribution
  const appointmentPaymentStatus = await consultAppointmentBookingModel.aggregate([
    {
      $match: {
        createdAt: { $gte: startDate, $lte: endDate },
        isDeleted: { $ne: true },
      }
    },
    {
      $group: {
        _id: '$payment.status',
        count: { $sum: 1 }
      }
    }
  ]);

  const instructorPaymentStatus = await consultInstructorBookingModel.aggregate([
    {
      $match: {
        createdAt: { $gte: startDate, $lte: endDate },
        isDeleted: { $ne: true },
      }
    },
    {
      $group: {
        _id: '$payment.status',
        count: { $sum: 1 }
      }
    }
  ]);

  return ({
    period,
    appointmentBookings,
    instructorBookings,
    appointmentServices,
    instructorServices,
    appointmentBookingsByDay,
    instructorBookingsByDay,
    appointmentPaymentStatus,
    instructorPaymentStatus
  });
    },
    ANALYTICS_CACHE_TTL_SECONDS
  );
}

export async function getTaxationAnalytics(period = "30d") {
  const cacheKey = `analytics:taxation:${period}`;
  return getOrSetCache(
    cacheKey,
    async () => {
  const { startDate, endDate } = getDateRange(period as string);

  // Tax expert bookings analytics
  const taxExpertBookings = await taxExpertBookingModel.aggregate([
    {
      $match: {
        createdAt: { $gte: startDate, $lte: endDate },
        isDeleted: { $ne: true },
      }
    },
    {
      $group: {
        _id: '$workflow.status',
        count: { $sum: 1 }
      }
    }
  ]);

  // Tax filings analytics
  const taxFilings = await taxFilingModel.aggregate([
    {
      $match: {
        createdAt: { $gte: startDate, $lte: endDate },
        isDeleted: { $ne: true },
      }
    },
    {
      $group: {
        _id: '$visaStatus',
        count: { $sum: 1 }
      }
    }
  ]);

  // Tax bookings by day
  const taxExpertBookingsByDay = await taxExpertBookingModel.aggregate([
    {
      $match: {
        createdAt: { $gte: startDate, $lte: endDate },
        isDeleted: { $ne: true },
      }
    },
    {
      $group: {
        _id: {
          year: { $year: '$createdAt' },
          month: { $month: '$createdAt' },
          day: { $dayOfMonth: '$createdAt' }
        },
        taxExpertCount: { $sum: 1 }
      }
    }
  ]);

  const taxFilingsByDay = await taxFilingModel.aggregate([
    {
      $match: {
        createdAt: { $gte: startDate, $lte: endDate },
        isDeleted: { $ne: true },
      }
    },
    {
      $group: {
        _id: {
          year: { $year: '$createdAt' },
          month: { $month: '$createdAt' },
          day: { $dayOfMonth: '$createdAt' }
        },
        taxFilingCount: { $sum: 1 }
      }
    }
  ]);

  // Payment status distribution
  const taxExpertPaymentStatus = await taxExpertBookingModel.aggregate([
    {
      $match: {
        createdAt: { $gte: startDate, $lte: endDate },
        isDeleted: { $ne: true },
      }
    },
    {
      $group: {
        _id: '$payment.status',
        count: { $sum: 1 }
      }
    }
  ]);

  const taxFilingPaymentStatus = await taxFilingModel.aggregate([
    {
      $match: {
        createdAt: { $gte: startDate, $lte: endDate },
        isDeleted: { $ne: true },
      }
    },
    {
      $group: {
        _id: '$payment.status',
        count: { $sum: 1 }
      }
    }
  ]);

  return ({
    period,
    taxExpertBookings,
    taxFilings,
    taxExpertBookingsByDay,
    taxFilingsByDay,
    taxExpertPaymentStatus,
    taxFilingPaymentStatus
  });
    },
    ANALYTICS_CACHE_TTL_SECONDS
  );
}

// Overall Dashboard Analytics
type BookingPaymentStats = {
  count: number;
  revenue: number;
  paidCount: number;
  statuses: Array<{ status: string; count: number }>;
  daily: Array<{ date: string; count: number; revenue: number }>;
};

type PeriodTotals = {
  count: number;
  revenue: number;
};

const getBookingPaymentStats = async (
  model: any,
  match: Record<string, unknown>,
  paidStatus: string,
  amountField: string
): Promise<BookingPaymentStats> => {
  const [count, statusGroups, dailyGroups] = await Promise.all([
    model.countDocuments(match),
    model.aggregate([
      { $match: match },
      {
        $group: {
          _id: { $ifNull: ["$payment.status", "UNKNOWN"] },
          count: { $sum: 1 },
        },
      },
      { $sort: { count: -1 } },
    ]),
    model.aggregate([
      { $match: match },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
          count: { $sum: 1 },
          revenue: {
            $sum: {
              $cond: [
                { $eq: ["$payment.status", paidStatus] },
                { $ifNull: [`$${amountField}`, 0] },
                0,
              ],
            },
          },
        },
      },
      { $sort: { _id: 1 } },
    ]),
  ]);

  const statuses = (statusGroups as Array<{ _id: string; count: number }>).map(
    (item) => ({ status: item._id, count: item.count })
  );
  const daily = (dailyGroups as Array<{ _id: string; count: number; revenue: number }>).map(
    (item) => ({ date: item._id, count: item.count, revenue: item.revenue ?? 0 })
  );

  return {
    count: count as number,
    revenue: daily.reduce((sum, item) => sum + item.revenue, 0),
    paidCount: statuses.find((item) => item.status === paidStatus)?.count ?? 0,
    statuses,
    daily,
  };
};

const getPeriodTotals = async (
  model: any,
  match: Record<string, unknown>,
  paidStatus: string,
  amountField: string
): Promise<PeriodTotals> => {
  const [count, paidGroups] = await Promise.all([
    model.countDocuments(match),
    model.aggregate([
      { $match: { ...match, "payment.status": paidStatus } },
      {
        $group: {
          _id: null,
          total: { $sum: { $ifNull: [`$${amountField}`, 0] } },
        },
      },
    ]),
  ]);

  return {
    count: count as number,
    revenue: (paidGroups[0]?.total as number) ?? 0,
  };
};

const mergeStatuses = (...groups: BookingPaymentStats["statuses"][]) => {
  const totals = new Map<string, number>();
  groups.forEach((group) =>
    group.forEach((item) =>
      totals.set(item.status, (totals.get(item.status) ?? 0) + item.count)
    )
  );

  return Array.from(totals, ([status, count]) => ({ status, count })).sort(
    (a, b) => b.count - a.count
  );
};

const mergeDailyCounts = (...groups: BookingPaymentStats["daily"][]) => {
  const totals = new Map<string, number>();
  groups.forEach((group) =>
    group.forEach((item) =>
      totals.set(item.date, (totals.get(item.date) ?? 0) + item.count)
    )
  );
  return totals;
};

export async function getDashboardAnalytics(period = "30d") {
  const cacheKey = `analytics:dashboard:${period}`;
  return getOrSetCache(
    cacheKey,
    async () => {
  const { startDate, endDate } = getDateRange(period as string);
  const rangeMs = endDate.getTime() - startDate.getTime();
  const previousStartDate = new Date(startDate.getTime() - rangeMs);

  const externalEventIds = await eventModel.distinct("_id", {
    isExternalEvent: true,
  });

  const eventMatch: Record<string, unknown> = {
    createdAt: { $gte: startDate, $lte: endDate },
    isDeleted: { $ne: true },
    ...(externalEventIds.length ? { eventId: { $nin: externalEventIds } } : {}),
  };
  const previousEventMatch: Record<string, unknown> = {
    ...eventMatch,
    createdAt: { $gte: previousStartDate, $lt: startDate },
  };
  const currentMatch = {
    createdAt: { $gte: startDate, $lte: endDate },
    isDeleted: { $ne: true },
  };
  const previousMatch = {
    createdAt: { $gte: previousStartDate, $lt: startDate },
    isDeleted: { $ne: true },
  };

  const [
    eventStats,
    flightStats,
    packageStats,
    appointmentStats,
    instructorStats,
    taxExpertStats,
    taxFilingStats,
    previousEvent,
    previousFlight,
    previousPackage,
    previousAppointment,
    previousInstructor,
    previousTaxExpert,
    previousTaxFiling,
  ] = await Promise.all([
    getBookingPaymentStats(
      eventBookingModel,
      eventMatch,
      EventBookingPaymentStatusEnum.PAID,
      "totalAmount"
    ),
    getBookingPaymentStats(
      travelFlightBookingModel,
      currentMatch,
      BookingPaymentStatusEnum.PAID,
      "payment.amount"
    ),
    getBookingPaymentStats(
      travelPackageBookingModel,
      currentMatch,
      BookingPaymentStatusEnum.PAID,
      "payment.amount"
    ),
    getBookingPaymentStats(
      consultAppointmentBookingModel,
      currentMatch,
      BookingPaymentStatusEnum.PAID,
      "payment.amount"
    ),
    getBookingPaymentStats(
      consultInstructorBookingModel,
      currentMatch,
      BookingPaymentStatusEnum.PAID,
      "payment.amount"
    ),
    getBookingPaymentStats(
      taxExpertBookingModel,
      currentMatch,
      BookingPaymentStatusEnum.PAID,
      "payment.amount"
    ),
    getBookingPaymentStats(
      taxFilingModel,
      currentMatch,
      BookingPaymentStatusEnum.PAID,
      "payment.amount"
    ),
    getPeriodTotals(
      eventBookingModel,
      previousEventMatch,
      EventBookingPaymentStatusEnum.PAID,
      "totalAmount"
    ),
    getPeriodTotals(
      travelFlightBookingModel,
      previousMatch,
      BookingPaymentStatusEnum.PAID,
      "payment.amount"
    ),
    getPeriodTotals(
      travelPackageBookingModel,
      previousMatch,
      BookingPaymentStatusEnum.PAID,
      "payment.amount"
    ),
    getPeriodTotals(
      consultAppointmentBookingModel,
      previousMatch,
      BookingPaymentStatusEnum.PAID,
      "payment.amount"
    ),
    getPeriodTotals(
      consultInstructorBookingModel,
      previousMatch,
      BookingPaymentStatusEnum.PAID,
      "payment.amount"
    ),
    getPeriodTotals(
      taxExpertBookingModel,
      previousMatch,
      BookingPaymentStatusEnum.PAID,
      "payment.amount"
    ),
    getPeriodTotals(
      taxFilingModel,
      previousMatch,
      BookingPaymentStatusEnum.PAID,
      "payment.amount"
    ),
  ]);

  const totals = {
    events: eventStats.count,
    flights: flightStats.count,
    packages: packageStats.count,
    appointments: appointmentStats.count,
    instructors: instructorStats.count,
    taxExperts: taxExpertStats.count,
    taxFilings: taxFilingStats.count,
  };

  const revenue = {
    events: eventStats.revenue,
    travel: flightStats.revenue + packageStats.revenue,
    consult: appointmentStats.revenue + instructorStats.revenue,
    taxation: taxExpertStats.revenue + taxFilingStats.revenue,
    total: 0,
  };
  revenue.total = revenue.events + revenue.travel + revenue.consult + revenue.taxation;

  const paid = {
    events: eventStats.paidCount,
    travel: flightStats.paidCount + packageStats.paidCount,
    consult: appointmentStats.paidCount + instructorStats.paidCount,
    taxation: taxExpertStats.paidCount + taxFilingStats.paidCount,
  };

  const paymentStatus = {
    events: eventStats.statuses,
    travel: mergeStatuses(flightStats.statuses, packageStats.statuses),
    consult: mergeStatuses(appointmentStats.statuses, instructorStats.statuses),
    taxation: mergeStatuses(taxExpertStats.statuses, taxFilingStats.statuses),
  };

  const daily = new Map<
    string,
    { date: string; events: number; travel: number; consult: number; taxation: number }
  >();
  const addDaily = (
    key: "events" | "travel" | "consult" | "taxation",
    values: Map<string, number>
  ) => {
    values.forEach((value, date) => {
      const row =
        daily.get(date) ?? { date, events: 0, travel: 0, consult: 0, taxation: 0 };
      row[key] += value;
      daily.set(date, row);
    });
  };
  addDaily("events", mergeDailyCounts(eventStats.daily));
  addDaily("travel", mergeDailyCounts(flightStats.daily, packageStats.daily));
  addDaily(
    "consult",
    mergeDailyCounts(appointmentStats.daily, instructorStats.daily)
  );
  addDaily(
    "taxation",
    mergeDailyCounts(taxExpertStats.daily, taxFilingStats.daily)
  );
  const bookingsByDay = Array.from(daily.values()).sort((a, b) =>
    a.date.localeCompare(b.date)
  );

  const previousTotals = {
    events: previousEvent.count,
    flights: previousFlight.count,
    packages: previousPackage.count,
    appointments: previousAppointment.count,
    instructors: previousInstructor.count,
    taxExperts: previousTaxExpert.count,
    taxFilings: previousTaxFiling.count,
  };

  const previousRevenue = {
    events: previousEvent.revenue,
    travel: previousFlight.revenue + previousPackage.revenue,
    consult: previousAppointment.revenue + previousInstructor.revenue,
    taxation: previousTaxExpert.revenue + previousTaxFiling.revenue,
    total: 0,
  };
  previousRevenue.total =
    previousRevenue.events +
    previousRevenue.travel +
    previousRevenue.consult +
    previousRevenue.taxation;

  const [
    recentEventBookings,
    recentTravelBookings,
    recentPackageBookings,
    recentAppointmentBookings,
    recentInstructorBookings,
    recentTaxExpertBookings,
    recentTaxFilings,
  ] = await Promise.all([
    eventBookingModel
      .find(eventMatch)
      .sort({ createdAt: -1 })
      .limit(3)
      .select("referenceNumber customer.name createdAt payment.status totalAmount")
      .lean(),
    travelFlightBookingModel
      .find(currentMatch)
      .sort({ createdAt: -1 })
      .limit(3)
      .select(
        "referenceNumber firstName lastName createdAt payment.status payment.amount"
      )
      .lean(),
    travelPackageBookingModel
      .find(currentMatch)
      .sort({ createdAt: -1 })
      .limit(3)
      .select(
        "referenceNumber firstName lastName destinationLocation createdAt payment.status payment.amount"
      )
      .lean(),
    consultAppointmentBookingModel
      .find(currentMatch)
      .sort({ createdAt: -1 })
      .limit(3)
      .select(
        "referenceNumber firstName lastName service createdAt payment.status payment.amount"
      )
      .lean(),
    consultInstructorBookingModel
      .find(currentMatch)
      .sort({ createdAt: -1 })
      .limit(3)
      .select(
        "referenceNumber firstName lastName service createdAt payment.status payment.amount"
      )
      .lean(),
    taxExpertBookingModel
      .find(currentMatch)
      .sort({ createdAt: -1 })
      .limit(3)
      .select(
        "referenceNumber firstName lastName createdAt payment.status payment.amount"
      )
      .lean(),
    taxFilingModel
      .find(currentMatch)
      .sort({ createdAt: -1 })
      .limit(3)
      .select(
        "referenceNumber firstName lastName visaStatus createdAt payment.status payment.amount"
      )
      .lean(),
  ]);

  type RecentBookingRow = {
    _id: unknown;
    referenceNumber?: string;
    firstName?: string | null;
    lastName?: string | null;
    totalAmount?: number;
    customer?: { name?: string | null };
    payment?: { amount?: number | null };
    createdAt: Date | string;
  };

  const customerName = (first?: string | null, last?: string | null) =>
    [first, last].filter(Boolean).join(" ") || "Customer";

  const recentItems = [
    ...(recentEventBookings as RecentBookingRow[]).map((booking) => ({
      id: String(booking._id),
      type: "EVENT",
      title: "Event booking",
      referenceNumber: booking.referenceNumber ?? "—",
      customerName: booking.customer?.name ?? "Customer",
      amount: booking.totalAmount ?? 0,
      createdAt: booking.createdAt,
    })),
    ...(recentTravelBookings as RecentBookingRow[]).map((booking) => ({
      id: String(booking._id),
      type: "TRAVEL",
      title: "Flight booking",
      referenceNumber: booking.referenceNumber ?? "—",
      customerName: customerName(booking.firstName, booking.lastName),
      amount: booking.payment?.amount ?? 0,
      createdAt: booking.createdAt,
    })),
    ...(recentPackageBookings as RecentBookingRow[]).map((booking) => ({
      id: String(booking._id),
      type: "TRAVEL",
      title: "Package booking",
      referenceNumber: booking.referenceNumber ?? "—",
      customerName: customerName(booking.firstName, booking.lastName),
      amount: booking.payment?.amount ?? 0,
      createdAt: booking.createdAt,
    })),
    ...(recentAppointmentBookings as RecentBookingRow[]).map((booking) => ({
      id: String(booking._id),
      type: "CONSULT",
      title: "Consult appointment",
      referenceNumber: booking.referenceNumber ?? "—",
      customerName: customerName(booking.firstName, booking.lastName),
      amount: booking.payment?.amount ?? 0,
      createdAt: booking.createdAt,
    })),
    ...(recentInstructorBookings as RecentBookingRow[]).map((booking) => ({
      id: String(booking._id),
      type: "CONSULT",
      title: "Instructor booking",
      referenceNumber: booking.referenceNumber ?? "—",
      customerName: customerName(booking.firstName, booking.lastName),
      amount: booking.payment?.amount ?? 0,
      createdAt: booking.createdAt,
    })),
    ...(recentTaxExpertBookings as RecentBookingRow[]).map((booking) => ({
      id: String(booking._id),
      type: "TAXATION",
      title: "Tax expert booking",
      referenceNumber: booking.referenceNumber ?? "—",
      customerName: customerName(booking.firstName, booking.lastName),
      amount: booking.payment?.amount ?? 0,
      createdAt: booking.createdAt,
    })),
    ...(recentTaxFilings as RecentBookingRow[]).map((booking) => ({
      id: String(booking._id),
      type: "TAXATION",
      title: "Tax filing",
      referenceNumber: booking.referenceNumber ?? "—",
      customerName: customerName(booking.firstName, booking.lastName),
      amount: booking.payment?.amount ?? 0,
      createdAt: booking.createdAt,
    })),
  ]
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    )
    .slice(0, 8);

  return ({
    period,
    totals,
    revenue,
    paid,
    previous: {
      totals: previousTotals,
      revenue: previousRevenue,
    },
    bookingsByDay,
    paymentStatus,
    recentActivity: {
      eventBookings: recentEventBookings,
      travelBookings: recentTravelBookings,
      items: recentItems,
    },
  });
    },
    ANALYTICS_CACHE_TTL_SECONDS
  );
}
