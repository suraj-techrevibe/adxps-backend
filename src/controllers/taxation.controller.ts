import express from "express";
import httpStatus from "http-status";

import { HydratedUser } from "../models";
import { ApiError } from "../utils/apiError";
import { catchAsync } from "../utils/catchAsync";
import { filterObject } from "../utils/filterObject";
import {
  canAccessClientRecord,
  clientScopeFilter,
} from "../utils/clientScope";
import { taxationService } from "../services";
import { dispatchDomainEmail, dispatchGoogleSheetUpdate } from "../queues/queues";

const createTaxFiling = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const taxFilingInfo = await taxationService.createTaxFiling(
      req.body,
      (req.user as HydratedUser | null)?.id ?? null
    );
    await Promise.all([
      dispatchDomainEmail("taxation-confirmation", {
        type: "filing-report",
        data: taxFilingInfo,
      }),
      dispatchDomainEmail("taxation-confirmation", {
        type: "filing-confirmation",
        data: taxFilingInfo,
      }),
      dispatchGoogleSheetUpdate({
        sheet: "tax-filing",
        data: taxFilingInfo,
      }),
    ]);
    res.status(httpStatus.CREATED).send(taxFilingInfo);
  }
);

const getTaxFilings = catchAsync(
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

    const result = await taxationService.queryTaxFilings(filters, options);
    res.status(httpStatus.OK).send(result);
  }
);

const getTaxFilingById = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const taxFilingDoc = await taxationService.getTaxFilingById(
      String(req.params.filingId)
    );

    if (!taxFilingDoc) {
      throw new ApiError(httpStatus.NOT_FOUND, "No tax filing found");
    }

    if (!(await canAccessClientRecord(req, taxFilingDoc.userId))) {
      throw new ApiError(httpStatus.NOT_FOUND, "No tax filing found");
    }

    res.status(httpStatus.OK).send(taxFilingDoc);
  }
);

const updateTaxFilingWorkflowById = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const taxFilingDoc = await taxationService.updateTaxFilingWorkflowById(
      String(req.params.filingId),
      req.body
    );

    res.status(httpStatus.OK).send(taxFilingDoc);
  }
);

const updateTaxFilingPaymentById = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const taxFilingDoc = await taxationService.updateTaxFilingPaymentById(
      String(req.params.filingId),
      req.body
    );

    res.status(httpStatus.OK).send(taxFilingDoc);
  }
);

const createTaxExpertBooking = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const taxExpertBookingInfo = await taxationService.createTaxExpertBooking(
      req.body,
      (req.user as HydratedUser | null)?.id ?? null
    );
    await Promise.all([
      dispatchDomainEmail("taxation-confirmation", {
        type: "expert-report",
        data: taxExpertBookingInfo,
      }),
      dispatchDomainEmail("taxation-confirmation", {
        type: "expert-confirmation",
        data: taxExpertBookingInfo,
      }),
      dispatchGoogleSheetUpdate({
        sheet: "tax-expert",
        data: taxExpertBookingInfo,
      }),
    ]);
    res.status(httpStatus.CREATED).send(taxExpertBookingInfo);
  }
);

const getTaxExpertBookings = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const filters = filterObject(req.query, [
      "referenceNumber",
      "search",
      "workflow_status",
      "payment_status",
      "fiscalYear",
    ]);
    const options = filterObject(req.query, ["sortBy", "limit", "page"]);

    if (filters.referenceNumber) {
      filters.referenceNumber = {
        $regex: `^${filters.referenceNumber}`,
        $options: "i",
      };
    }

    if (filters.search) {
      const searchRegex = new RegExp(filters.search, "i");
      filters.$or = [
        { referenceNumber: searchRegex },
        { email: searchRegex },
        { firstName: searchRegex },
        { lastName: searchRegex },
        { phone: searchRegex },
      ];
      delete filters.search;
    }

    if (filters.workflow_status) {
      const statuses = Array.isArray(filters.workflow_status)
        ? filters.workflow_status
        : [filters.workflow_status];
      filters["workflow.status"] = { $in: statuses };
      delete filters.workflow_status;
    }

    if (filters.payment_status) {
      const statuses = Array.isArray(filters.payment_status)
        ? filters.payment_status
        : [filters.payment_status];
      filters["payment.status"] = { $in: statuses };
      delete filters.payment_status;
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

    const result = await taxationService.queryTaxExpertBookings(
      filters,
      options
    );
    res.status(httpStatus.OK).send(result);
  }
);

const getTaxExpertBookingById = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const taxExpertBookingDoc = await taxationService.getTaxExpertBookingById(
      String(req.params.expertBookingId)
    );

    if (!taxExpertBookingDoc) {
      throw new ApiError(httpStatus.NOT_FOUND, "No booking found");
    }

    if (!(await canAccessClientRecord(req, taxExpertBookingDoc.userId))) {
      throw new ApiError(httpStatus.NOT_FOUND, "No booking found");
    }

    res.status(httpStatus.OK).send(taxExpertBookingDoc);
  }
);

const updateTaxExpertBookingWorkflowById = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const taxExpertBookingDoc =
      await taxationService.updateTaxExpertBookingWorkflowById(
        String(req.params.expertBookingId),
        req.body
      );

    res.status(httpStatus.OK).send(taxExpertBookingDoc);
  }
);

const updateTaxExpertBookingPaymentById = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const taxExpertBookingDoc =
      await taxationService.updateTaxExpertBookingPaymentById(
        String(req.params.expertBookingId),
        req.body
      );

    res.status(httpStatus.OK).send(taxExpertBookingDoc);
  }
);

const createTaxFilingCheckout = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const { successUrl, cancelUrl } = req.body;

    const appName = (req as { appName?: string }).appName || "default";

    const result = await taxationService.createTaxFilingCheckout(
      appName,
      String(req.params.filingId),
      successUrl,
      cancelUrl
    );

    res.status(httpStatus.OK).send(result);
  }
);

const deleteTaxFiling = catchAsync(
  async (req: express.Request, res: express.Response) => {
    await taxationService.deleteTaxFilingById(req.params.taxFilingId as string);
    res.status(httpStatus.NO_CONTENT).send();
  }
);

const deleteTaxExpertBooking = catchAsync(
  async (req: express.Request, res: express.Response) => {
    await taxationService.deleteTaxExpertBookingById(req.params.taxExpertBookingId as string);
    res.status(httpStatus.NO_CONTENT).send();
  }
);

export {
  createTaxFiling,
  getTaxFilings,
  getTaxFilingById,
  updateTaxFilingWorkflowById,
  updateTaxFilingPaymentById,
  createTaxExpertBooking,
  getTaxExpertBookings,
  getTaxExpertBookingById,
  updateTaxExpertBookingWorkflowById,
  updateTaxExpertBookingPaymentById,
  createTaxFilingCheckout,
  deleteTaxFiling,
  deleteTaxExpertBooking,
};
