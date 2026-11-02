import { Request, Response } from "express";
import { catchAsync } from "../utils/catchAsync";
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
  AnalyticsRequestQuery,
  RevenueByStatusItem,
  BookingsByDayItem,
  EventSummaryItem,
  LatestEventItem,
  EventOptionItem,
  PaymentMethodItem,
  EventAnalyticsResponse,
  ACTIVE_BOOKING_MATCH,
  getDateRange,
  normalizePeriod,
  normalizeEventId,
} from "../utils/analytics";

// Event Analytics
export const getEventAnalytics = catchAsync(async (req: Request, res: Response) => {
  const { period: rawPeriod } = req.query as AnalyticsRequestQuery;
  const period = normalizePeriod(rawPeriod);
  const requestedEventId = normalizeEventId(req);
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
      },
    },
  ]);
  const paidBookings = revenueKpis[0]?.paidBookings ?? 0;
  const totalRevenue = revenueKpis[0]?.totalRevenue ?? 0;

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

  res.json(response);
});

// Travel Analytics
export const getTravelAnalytics = catchAsync(async (req: Request, res: Response) => {
  const { period = '30d' } = req.query;
  const { startDate, endDate } = getDateRange(period as string);

  // Flight bookings analytics
  const flightBookings = await travelFlightBookingModel.aggregate([
    {
      $match: {
        createdAt: { $gte: startDate, $lte: endDate }
      }
    },
    {
      $group: {
        _id: '$travelType',
        count: { $sum: 1 },
        revenue: { $sum: '$payment.amount' }
      }
    }
  ]);

  // Package bookings analytics
  const packageBookings = await travelPackageBookingModel.aggregate([
    {
      $match: {
        createdAt: { $gte: startDate, $lte: endDate }
      }
    },
    {
      $group: {
        _id: '$destinationLocation',
        count: { $sum: 1 },
        revenue: { $sum: '$payment.amount' }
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
        createdAt: { $gte: startDate, $lte: endDate }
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
        createdAt: { $gte: startDate, $lte: endDate }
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
        createdAt: { $gte: startDate, $lte: endDate }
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
        createdAt: { $gte: startDate, $lte: endDate }
      }
    },
    {
      $group: {
        _id: '$payment.status',
        count: { $sum: 1 }
      }
    }
  ]);

  res.json({
    period,
    flightBookings,
    packageBookings,
    travelBookingsByDay,
    packageBookingsByDay,
    flightPaymentStatus,
    packagePaymentStatus
  });
});

// Consult Analytics
export const getConsultAnalytics = catchAsync(async (req: Request, res: Response) => {
  const { period = '30d' } = req.query;
  const { startDate, endDate } = getDateRange(period as string);

  // Appointment bookings analytics
  const appointmentBookings = await consultAppointmentBookingModel.aggregate([
    {
      $match: {
        createdAt: { $gte: startDate, $lte: endDate }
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
        createdAt: { $gte: startDate, $lte: endDate }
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
        createdAt: { $gte: startDate, $lte: endDate }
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
        createdAt: { $gte: startDate, $lte: endDate }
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
        createdAt: { $gte: startDate, $lte: endDate }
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
        createdAt: { $gte: startDate, $lte: endDate }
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
        createdAt: { $gte: startDate, $lte: endDate }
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
        createdAt: { $gte: startDate, $lte: endDate }
      }
    },
    {
      $group: {
        _id: '$payment.status',
        count: { $sum: 1 }
      }
    }
  ]);

  res.json({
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
});

// Taxation Analytics
export const getTaxationAnalytics = catchAsync(async (req: Request, res: Response) => {
  const { period = '30d' } = req.query;
  const { startDate, endDate } = getDateRange(period as string);

  // Tax expert bookings analytics
  const taxExpertBookings = await taxExpertBookingModel.aggregate([
    {
      $match: {
        createdAt: { $gte: startDate, $lte: endDate }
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
        createdAt: { $gte: startDate, $lte: endDate }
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
        createdAt: { $gte: startDate, $lte: endDate }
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
        createdAt: { $gte: startDate, $lte: endDate }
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
        createdAt: { $gte: startDate, $lte: endDate }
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
        createdAt: { $gte: startDate, $lte: endDate }
      }
    },
    {
      $group: {
        _id: '$payment.status',
        count: { $sum: 1 }
      }
    }
  ]);

  res.json({
    period,
    taxExpertBookings,
    taxFilings,
    taxExpertBookingsByDay,
    taxFilingsByDay,
    taxExpertPaymentStatus,
    taxFilingPaymentStatus
  });
});

// Overall Dashboard Analytics
export const getDashboardAnalytics = catchAsync(async (req: Request, res: Response) => {
  const { period = '30d' } = req.query;
  const { startDate, endDate } = getDateRange(period as string);

  // Total bookings across all modules
  const totalEventBookings = await eventBookingModel.countDocuments({
    createdAt: { $gte: startDate, $lte: endDate }
  });

  const totalFlightBookings = await travelFlightBookingModel.countDocuments({
    createdAt: { $gte: startDate, $lte: endDate }
  });

  const totalPackageBookings = await travelPackageBookingModel.countDocuments({
    createdAt: { $gte: startDate, $lte: endDate }
  });

  const totalAppointmentBookings = await consultAppointmentBookingModel.countDocuments({
    createdAt: { $gte: startDate, $lte: endDate }
  });

  const totalInstructorBookings = await consultInstructorBookingModel.countDocuments({
    createdAt: { $gte: startDate, $lte: endDate }
  });

  const totalTaxExpertBookings = await taxExpertBookingModel.countDocuments({
    createdAt: { $gte: startDate, $lte: endDate }
  });

  const totalTaxFilings = await taxFilingModel.countDocuments({
    createdAt: { $gte: startDate, $lte: endDate }
  });

  // Revenue calculation
  const eventRevenue = await eventBookingModel.aggregate([
    {
      $match: {
        createdAt: { $gte: startDate, $lte: endDate },
        'payment.status': EventBookingPaymentStatusEnum.PAID
      }
    },
    {
      $group: {
        _id: null,
        total: { $sum: '$totalAmount' }
      }
    }
  ]);

  const travelRevenue = await travelFlightBookingModel.aggregate([
    {
      $match: {
        createdAt: { $gte: startDate, $lte: endDate },
        'payment.status': BookingPaymentStatusEnum.PAID
      }
    },
    {
      $group: {
        _id: null,
        total: { $sum: '$payment.amount' }
      }
    }
  ]);

  const packageRevenue = await travelPackageBookingModel.aggregate([
    {
      $match: {
        createdAt: { $gte: startDate, $lte: endDate },
        'payment.status': BookingPaymentStatusEnum.PAID
      }
    },
    {
      $group: {
        _id: null,
        total: { $sum: '$payment.amount' }
      }
    }
  ]);

  // Recent activity
  const recentEventBookings = await eventBookingModel.find({
    createdAt: { $gte: startDate, $lte: endDate }
  })
  .sort({ createdAt: -1 })
  .limit(5)
  .select('referenceNumber customer.name createdAt payment.status totalAmount');

  const recentTravelBookings = await travelFlightBookingModel.find({
    createdAt: { $gte: startDate, $lte: endDate }
  })
  .sort({ createdAt: -1 })
  .limit(5)
  .select('referenceNumber firstName lastName createdAt payment.status payment.amount');

  res.json({
    period,
    totals: {
      events: totalEventBookings,
      flights: totalFlightBookings,
      packages: totalPackageBookings,
      appointments: totalAppointmentBookings,
      instructors: totalInstructorBookings,
      taxExperts: totalTaxExpertBookings,
      taxFilings: totalTaxFilings
    },
    revenue: {
      events: eventRevenue[0]?.total || 0,
      travel: (travelRevenue[0]?.total || 0) + (packageRevenue[0]?.total || 0)
    },
    recentActivity: {
      eventBookings: recentEventBookings,
      travelBookings: recentTravelBookings
    }
  });
});