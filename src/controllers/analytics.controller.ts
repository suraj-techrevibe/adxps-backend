import { Request, Response } from "express";
import { catchAsync } from "../utils/catchAsync";
import { eventBookingModel } from "../models/eventBooking.model";
import { travelFlightBookingModel } from "../models/travelFlightBooking.model";
import { travelPackageBookingModel } from "../models/travelPackageBooking.model";
import { consultAppointmentBookingModel } from "../models/consultAppointmentBooking.model";
import { consultInstructorBookingModel } from "../models/consultInstrutorBooking.model";
import { taxExpertBookingModel } from "../models/taxExpertBooking.model";
import { taxFilingModel } from "../models/taxFiling.model";
import { EventBookingPaymentStatusEnum, BookingPaymentStatusEnum } from "../lib/enums";

// Helper function to get date range for analytics
const getDateRange = (period: string) => {
  const now = new Date();
  let startDate = new Date();
  
  switch (period) {
    case '7d':
      startDate.setDate(now.getDate() - 7);
      break;
    case '30d':
      startDate.setDate(now.getDate() - 30);
      break;
    case '90d':
      startDate.setDate(now.getDate() - 90);
      break;
    case '1y':
      startDate.setFullYear(now.getFullYear() - 1);
      break;
    default:
      startDate.setDate(now.getDate() - 30);
  }
  
  return { startDate, endDate: now };
};

// Event Analytics
export const getEventAnalytics = catchAsync(async (req: Request, res: Response) => {
  const { period = '30d' } = req.query;
  const { startDate, endDate } = getDateRange(period as string);

  // Total bookings
  const totalBookings = await eventBookingModel.countDocuments({
    createdAt: { $gte: startDate, $lte: endDate }
  });

  // Revenue by status
  const revenueByStatus = await eventBookingModel.aggregate([
    {
      $match: {
        createdAt: { $gte: startDate, $lte: endDate }
      }
    },
    {
      $group: {
        _id: '$payment.status',
        totalRevenue: { $sum: '$totalAmount' },
        count: { $sum: 1 }
      }
    }
  ]);

  // Bookings by day
  const bookingsByDay = await eventBookingModel.aggregate([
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
        count: { $sum: 1 },
        revenue: { $sum: '$totalAmount' }
      }
    },
    {
      $sort: { '_id.year': 1, '_id.month': 1, '_id.day': 1 }
    }
  ]);

  // Top events by bookings
  const topEvents = await eventBookingModel.aggregate([
    {
      $match: {
        createdAt: { $gte: startDate, $lte: endDate }
      }
    },
    {
      $group: {
        _id: '$eventId',
        count: { $sum: 1 },
        revenue: { $sum: '$totalAmount' }
      }
    },
    {
      $sort: { count: -1 }
    },
    {
      $limit: 10
    }
  ]);

  // Payment method distribution
  const paymentMethods = await eventBookingModel.aggregate([
    {
      $match: {
        createdAt: { $gte: startDate, $lte: endDate },
        'payment.method': { $exists: true, $ne: null, $nin: ['', null] }
      }
    },
    {
      $group: {
        _id: '$payment.method',
        count: { $sum: 1 }
      }
    }
  ]);

  res.json({
    period,
    totalBookings,
    revenueByStatus,
    bookingsByDay,
    topEvents,
    paymentMethods
  });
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