import express from "express";
import httpStatus from "http-status";

import { travelService } from "../services";
import {
  dispatchDomainEmail,
  dispatchGoogleSheetUpdate,
  dispatchTelegramNotification,
} from "../queues/queues";
import { HydratedUser } from "../models";
import { ApiError } from "../utils/apiError";
import { catchAsync } from "../utils/catchAsync";
import { FlightDealStatusEnum } from "../lib/enums";
import { filterObject } from "../utils/filterObject";
import {
  canAccessClientRecord,
  clientScopeFilter,
} from "../utils/clientScope";

const createTravelFlightBooking = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const travelFlightBookingInfo =
      await travelService.createTravelFlightBooking(
        req.body,
        (req.user as HydratedUser | null)?.id ?? null
      );
    await Promise.all([
      dispatchDomainEmail("travel-receipt", {
        type: "flight",
        data: travelFlightBookingInfo,
      }),
      dispatchGoogleSheetUpdate({
        sheet: "travel-flight",
        data: travelFlightBookingInfo,
      }),
      dispatchTelegramNotification({
        type: "travel",
        subType: "flight-booking",
        data: travelFlightBookingInfo,
      }),
    ]);
    res.status(httpStatus.CREATED).send(travelFlightBookingInfo);
  }
);

const getTravelFlightBookings = catchAsync(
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

    const result = await travelService.queryTravelFlightBookings(
      filters,
      options
    );
    res.status(httpStatus.OK).send(result);
  }
);

const getTravelFlightBookingById = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const travelFlightBookingDoc =
      await travelService.getTravelFlightBookingById(
        req.params.flightBookingId as string
      );

    if (!travelFlightBookingDoc) {
      throw new ApiError(httpStatus.NOT_FOUND, "No booking found");
    }

    if (!(await canAccessClientRecord(req, travelFlightBookingDoc.userId))) {
      throw new ApiError(httpStatus.NOT_FOUND, "No booking found");
    }

    res.status(httpStatus.OK).send(travelFlightBookingDoc);
  }
);

const updateTravelFlightBookingWorkflowById = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const travelFlightBookingDoc =
      await travelService.updateTravelFlightBookingWorkflowById(
        req.params.flightBookingId as string,
        req.body
      );

    res.status(httpStatus.OK).send(travelFlightBookingDoc);
  }
);

const updateTravelFlightBookingPaymentById = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const travelFlightBookingDoc =
      await travelService.updateTravelFlightBookingPaymentById(
        req.params.flightBookingId as string,
        req.body
      );

    res.status(httpStatus.OK).send(travelFlightBookingDoc);
  }
);

const createTravelPackageBooking = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const travelPackageBookingInfo =
      await travelService.createTravelPackageBooking(
        req.body,
        (req.user as HydratedUser | null)?.id ?? null
      );
    await Promise.all([
      dispatchDomainEmail("travel-receipt", {
        type: "package",
        data: travelPackageBookingInfo,
      }),
      dispatchGoogleSheetUpdate({
        sheet: "travel-package",
        data: travelPackageBookingInfo,
      }),
      dispatchTelegramNotification({
        type: "travel",
        subType: "package-booking",
        data: travelPackageBookingInfo,
      }),
    ]);
    res.status(httpStatus.CREATED).send(travelPackageBookingInfo);
  }
);

const getTravelPackageBookings = catchAsync(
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

    const result = await travelService.queryTravelPackageBookings(
      filters,
      options
    );
    res.status(httpStatus.OK).send(result);
  }
);

const getTravelPackageBookingById = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const travelPackageBookingDoc =
      await travelService.getTravelPackageBookingById(
        req.params.packageBookingId as string
      );

    if (!travelPackageBookingDoc) {
      throw new ApiError(httpStatus.NOT_FOUND, "No booking found");
    }

    if (!(await canAccessClientRecord(req, travelPackageBookingDoc.userId))) {
      throw new ApiError(httpStatus.NOT_FOUND, "No booking found");
    }

    res.status(httpStatus.OK).send(travelPackageBookingDoc);
  }
);

const updateTravelPackageBookingWorkflowById = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const travelPackageBookingDoc =
      await travelService.updateTravelPackageBookingWorkflowById(
        req.params.packageBookingId as string,
        req.body
      );

    res.status(httpStatus.OK).send(travelPackageBookingDoc);
  }
);

const updateTravelPackageBookingPaymentById = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const travelPackageBookingDoc =
      await travelService.updateTravelPackageBookingPaymentById(
        req.params.packageBookingId as string,
        req.body
      );

    res.status(httpStatus.OK).send(travelPackageBookingDoc);
  }
);

const createTravelFlightDeal = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const travelFlightDeal = await travelService.createTravelFlightDeal(
      req.body
    );
    res.status(httpStatus.CREATED).send(travelFlightDeal);
  }
);

const getTravelFlightDeals = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const filter = filterObject(req.query, [
      "travelType",
      "ticketCategory",
      "status",
      "fiscalYear",
    ]);
    const options = filterObject(req.query, ["sortBy", "limit", "page"]);

    if (filter.fiscalYear) {
      const fiscalYearsList = Array.isArray(filter.fiscalYear)
        ? filter.fiscalYear
        : [filter.fiscalYear];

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
        filter.createdAt = dateRanges[0];
      } else if (dateRanges.length > 1) {
        filter.$or = dateRanges.map((d) => ({ createdAt: d }));
      }
      delete filter.fiscalYear;
    }

    const result = await travelService.queryTravelFlightDeals(filter, options);
    res.status(httpStatus.OK).send(result);
  }
);

const getTravelFlightDeal = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const travelFlightDeal = await travelService.getTravelFlightDealById(
      req.params.flightDealId as string
    );

    if (!travelFlightDeal) {
      throw new ApiError(httpStatus.NOT_FOUND, "No flight deal found");
    }

    res.status(httpStatus.OK).send(travelFlightDeal);
  }
);

const getPublicTravelFlightDeals = catchAsync(
  async (req: express.Request, res: express.Response) => {
    let filter = filterObject(req.query, ["travelType", "ticketCategory"]);
    filter = { ...filter, status: FlightDealStatusEnum.PUBLISHED };

    const options = filterObject(req.query, ["sortBy", "limit", "page"]);

    const result = await travelService.queryTravelFlightDeals(filter, options);
    res.status(httpStatus.OK).send(result);
  }
);

const getPublicTravelFlightDeal = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const travelFlightDeal = await travelService.getTravelFlightDealById(
      req.params.flightDealId as string
    );

    if (!travelFlightDeal) {
      throw new ApiError(httpStatus.NOT_FOUND, "No flight deal found");
    }

    if (travelFlightDeal.status !== FlightDealStatusEnum.PUBLISHED) {
      throw new ApiError(httpStatus.FORBIDDEN, "Flight is not published");
    }

    res.status(httpStatus.OK).send(travelFlightDeal);
  }
);

const updateTravelFlightDeal = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const travelFlightDeal = await travelService.updateTravelFlightDealById(
      req.params.flightDealId as string,
      req.body
    );

    if (!travelFlightDeal) {
      throw new ApiError(httpStatus.NOT_FOUND, "No flight deal found");
    }

    res.status(httpStatus.OK).send(travelFlightDeal);
  }
);

const changeTravelFlightDealStatus = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const travelFlightDeal =
      await travelService.changeTravelFlightDealStatusById(
        req.params.flightDealId as string,
        req.body
      );

    if (!travelFlightDeal) {
      throw new ApiError(httpStatus.NOT_FOUND, "No flight deal found");
    }

    res.status(httpStatus.OK).send(travelFlightDeal);
  }
);

const deleteTravelFlightDeal = catchAsync(
  async (req: express.Request, res: express.Response) => {
    await travelService.deleteTravelFlightDealById(req.params.flightDealId as string);
    res.status(httpStatus.NO_CONTENT).send();
  }
);

const deleteTravelFlightBooking = catchAsync(
  async (req: express.Request, res: express.Response) => {
    await travelService.deleteTravelFlightBookingById(req.params.flightBookingId as string);
    res.status(httpStatus.NO_CONTENT).send();
  }
);

const deleteTravelPackageBooking = catchAsync(
  async (req: express.Request, res: express.Response) => {
    await travelService.deleteTravelPackageBookingById(req.params.packageBookingId as string);
    res.status(httpStatus.NO_CONTENT).send();
  }
);

export {
  createTravelFlightBooking,
  getTravelFlightBookings,
  getTravelFlightBookingById,
  updateTravelFlightBookingWorkflowById,
  updateTravelFlightBookingPaymentById,
  createTravelPackageBooking,
  getTravelPackageBookings,
  getTravelPackageBookingById,
  updateTravelPackageBookingWorkflowById,
  updateTravelPackageBookingPaymentById,
  createTravelFlightDeal,
  getTravelFlightDeals,
  getTravelFlightDeal,
  getPublicTravelFlightDeals,
  getPublicTravelFlightDeal,
  updateTravelFlightDeal,
  changeTravelFlightDealStatus,
  deleteTravelFlightDeal,
  deleteTravelFlightBooking,
  deleteTravelPackageBooking,
};
