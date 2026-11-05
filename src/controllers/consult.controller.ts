import express from "express";
import httpStatus from "http-status";

import { consultService } from "../services";
import {
  dispatchDomainEmail,
  dispatchGoogleSheetUpdate,
  dispatchTelegramNotification,
} from "../queues/queues";
import { HydratedUser } from "../models";
import { ApiError } from "../utils/apiError";
import { catchAsync } from "../utils/catchAsync";
import { filterObject } from "../utils/filterObject";
import {
  canAccessClientRecord,
  clientScopeFilter,
} from "../utils/clientScope";

const createConsultAppointmentBooking = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const consultAppointmentBookingInfo =
      await consultService.createConsultAppointmentBooking(
        req.body,
        (req.user as HydratedUser | null)?.id ?? null
      );
    await Promise.all([
      dispatchDomainEmail("consult-confirmation", {
        type: "appointment-report",
        data: consultAppointmentBookingInfo,
      }),
      dispatchDomainEmail("consult-confirmation", {
        type: "appointment-booking",
        data: consultAppointmentBookingInfo,
      }),
      dispatchGoogleSheetUpdate({
        sheet: "consult-appointment",
        data: consultAppointmentBookingInfo,
      }),
      dispatchTelegramNotification({
        type: "consult",
        subType: "appointment-booking",
        data: consultAppointmentBookingInfo,
      }),
    ]);
    res.status(httpStatus.CREATED).send(consultAppointmentBookingInfo);
  }
);

const getConsultAppointmentBookings = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const filters = filterObject(req.query, ["referenceNumber", "fiscalYear"]);
    const options = filterObject(req.query, ["sortBy", "limit", "page"]);

    if (filters.referenceNumber) {
      filters.referenceNumber = {
        $regex: `^${filters.referenceNumber}`,
        $options: "i",
      };
    }

    if (filters.fiscalYear) {
      const fiscalYearsList = Array.isArray(filters.fiscalYear)
        ? filters.fiscalYear
        : [filters.fiscalYear];

      const dateRanges = fiscalYearsList
        .map((fy: string) => {
          const [startYearStr, endYearStr] = fy.split("/");
          const startYear = parseInt(startYearStr, 10);
          const endYear = parseInt(endYearStr, 10);
          if (!isNaN(startYear) && !isNaN(endYear)) {
            return {
              $gte: new Date(`${startYear}-07-01T00:00:00.000Z`),
              $lte: new Date(`${endYear}-06-30T23:59:59.999Z`),
            };
          }
          return null;
        })
        .filter(Boolean);

      if (dateRanges.length === 1) {
        filters.createdAt = dateRanges[0];
      } else if (dateRanges.length > 1) {
        filters.$or = dateRanges.map((d) => ({ createdAt: d }));
      }
      delete filters.fiscalYear;
    }

    const clientScope = await clientScopeFilter(req);
    if (clientScope) {
      filters.userId = clientScope.userId;
    }

    const result = await consultService.queryConsultAppointmentBookings(
      filters,
      options
    );
    res.status(httpStatus.OK).send(result);
  }
);

const getConsultAppointmentBookingById = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const consultAppointmentBookingDoc =
      await consultService.getConsultAppointmentBookingById(
        req.params.appointmentBookingId as string
      );

    if (!consultAppointmentBookingDoc) {
      throw new ApiError(httpStatus.NOT_FOUND, "No booking found");
    }

    if (
      !(await canAccessClientRecord(req, consultAppointmentBookingDoc.userId))
    ) {
      throw new ApiError(httpStatus.NOT_FOUND, "No booking found");
    }

    res.status(httpStatus.OK).send(consultAppointmentBookingDoc);
  }
);

const updateConsultAppointmentBookingWorkflowById = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const consultAppointmentBookingDoc =
      await consultService.updateConsultAppointmentBookingWorkflowById(
        req.params.appointmentBookingId as string,
        req.body
      );

    res.status(httpStatus.OK).send(consultAppointmentBookingDoc);
  }
);

const updateConsultAppointmentBookingPaymentById = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const consultAppointmentBookingDoc =
      await consultService.updateConsultAppointmentBookingPaymentById(
        req.params.appointmentBookingId as string,
        req.body
      );

    res.status(httpStatus.OK).send(consultAppointmentBookingDoc);
  }
);

const createConsultInstructorBooking = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const consultInstructorBookingInfo =
      await consultService.createConsultInstructorBooking(
        req.body,
        (req.user as HydratedUser | null)?.id ?? null
      );
    await Promise.all([
      dispatchDomainEmail("consult-confirmation", {
        type: "instructor-report",
        data: consultInstructorBookingInfo,
      }),
      dispatchDomainEmail("consult-confirmation", {
        type: "instructor-booking",
        data: consultInstructorBookingInfo,
      }),
      dispatchGoogleSheetUpdate({
        sheet: "consult-instructor",
        data: consultInstructorBookingInfo,
      }),
      dispatchTelegramNotification({
        type: "consult",
        subType: "instructor-booking",
        data: consultInstructorBookingInfo,
      }),
    ]);
    res.status(httpStatus.CREATED).send(consultInstructorBookingInfo);
  }
);

const getConsultInstructorBookings = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const filters = filterObject(req.query, ["referenceNumber", "fiscalYear"]);
    const options = filterObject(req.query, ["sortBy", "limit", "page"]);

    if (filters.referenceNumber) {
      filters.referenceNumber = {
        $regex: `^${filters.referenceNumber}`,
        $options: "i",
      };
    }

    if (filters.fiscalYear) {
      const fiscalYearsList = Array.isArray(filters.fiscalYear)
        ? filters.fiscalYear
        : [filters.fiscalYear];

      const dateRanges = fiscalYearsList
        .map((fy: string) => {
          const [startYearStr, endYearStr] = fy.split("/");
          const startYear = parseInt(startYearStr, 10);
          const endYear = parseInt(endYearStr, 10);
          if (!isNaN(startYear) && !isNaN(endYear)) {
            return {
              $gte: new Date(`${startYear}-07-01T00:00:00.000Z`),
              $lte: new Date(`${endYear}-06-30T23:59:59.999Z`),
            };
          }
          return null;
        })
        .filter(Boolean);

      if (dateRanges.length === 1) {
        filters.createdAt = dateRanges[0];
      } else if (dateRanges.length > 1) {
        filters.$or = dateRanges.map((d) => ({ createdAt: d }));
      }
      delete filters.fiscalYear;
    }

    const clientScope = await clientScopeFilter(req);
    if (clientScope) {
      filters.userId = clientScope.userId;
    }

    const result = await consultService.queryConsultInstructorBookings(
      filters,
      options
    );
    res.status(httpStatus.OK).send(result);
  }
);

const getConsultInstructorBookingById = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const consultInstructorBookingDoc =
      await consultService.getConsultInstructorBookingById(
        req.params.instructorBookingId as string
      );

    if (!consultInstructorBookingDoc) {
      throw new ApiError(httpStatus.NOT_FOUND, "No booking found");
    }

    if (
      !(await canAccessClientRecord(req, consultInstructorBookingDoc.userId))
    ) {
      throw new ApiError(httpStatus.NOT_FOUND, "No booking found");
    }

    res.status(httpStatus.OK).send(consultInstructorBookingDoc);
  }
);

const updateConsultInstructorBookingWorkflowById = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const consultInstructorBookingDoc =
      await consultService.updateConsultInstructorBookingWorkflowById(
        req.params.instructorBookingId as string,
        req.body
      );

    res.status(httpStatus.OK).send(consultInstructorBookingDoc);
  }
);

const updateConsultInstructorBookingPaymentById = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const consultInstructorBookingDoc =
      await consultService.updateConsultInstructorBookingPaymentById(
        req.params.instructorBookingId as string,
        req.body
      );

    res.status(httpStatus.OK).send(consultInstructorBookingDoc);
  }
);

const deleteConsultAppointmentBooking = catchAsync(
  async (req: express.Request, res: express.Response) => {
    await consultService.deleteConsultAppointmentBookingById(req.params.appointmentBookingId as string);
    res.status(httpStatus.NO_CONTENT).send();
  }
);

const deleteConsultInstructorBooking = catchAsync(
  async (req: express.Request, res: express.Response) => {
    await consultService.deleteConsultInstructorBookingById(req.params.instructorBookingId as string);
    res.status(httpStatus.NO_CONTENT).send();
  }
);

export {
  createConsultAppointmentBooking,
  getConsultAppointmentBookings,
  getConsultAppointmentBookingById,
  updateConsultAppointmentBookingWorkflowById,
  updateConsultAppointmentBookingPaymentById,
  createConsultInstructorBooking,
  getConsultInstructorBookings,
  getConsultInstructorBookingById,
  updateConsultInstructorBookingWorkflowById,
  updateConsultInstructorBookingPaymentById,
  deleteConsultAppointmentBooking,
  deleteConsultInstructorBooking,
};
