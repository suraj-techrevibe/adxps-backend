import express from "express";
import httpStatus from "http-status";

import { ApiError } from "../utils/apiError";
import { catchAsync } from "../utils/catchAsync";
import { filterObject } from "../utils/filterObject";
import { taxationService, emailService, googleSheetService } from "../services";

const createTaxFiling = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const taxFilingInfo = await taxationService.createTaxFiling(req.body);
    await Promise.allSettled([
      emailService.sendTaxFilingReportEmail(taxFilingInfo),
      emailService.sendTaxFilingConfirmationEmail(taxFilingInfo),
      googleSheetService.updateTaxFilingSheet(taxFilingInfo),
    ]);
    res.status(httpStatus.CREATED).send(taxFilingInfo);
  }
);

const getTaxFilings = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const filters = filterObject(req.query, ["referenceNumber"]);
    const options = filterObject(req.query, ["sortBy", "limit", "page"]);

    if (filters.referenceNumber) {
      filters.referenceNumber = {
        $regex: `^${filters.referenceNumber}`,
        $options: "i",
      };
    }

    const result = await taxationService.queryTaxFilings(filters, options);
    res.status(httpStatus.CREATED).send(result);
  }
);

const getTaxFilingById = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const taxFilingDoc = await taxationService.getTaxFilingById(
      req.params.taxFilingId
    );

    if (!taxFilingDoc) {
      throw new ApiError(httpStatus.NOT_FOUND, "No tax filing found");
    }

    res.status(httpStatus.OK).send(taxFilingDoc);
  }
);

const updateTaxFilingWorkflowById = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const taxFilingDoc = await taxationService.updateTaxFilingWorkflowById(
      req.params.taxFilingId,
      req.body
    );

    res.status(httpStatus.OK).send(taxFilingDoc);
  }
);

const updateTaxFilingPaymentById = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const taxFilingDoc = await taxationService.updateTaxFilingPaymentById(
      req.params.taxFilingId,
      req.body
    );

    res.status(httpStatus.OK).send(taxFilingDoc);
  }
);

const createTaxExpertBooking = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const taxExpertBookingInfo = await taxationService.createTaxExpertBooking(
      req.body
    );
    await Promise.allSettled([
      emailService.sendTaxExpertBookingReportEmail(taxExpertBookingInfo),
      emailService.sendTaxExpertBookingConfirmationEmail(taxExpertBookingInfo),
      googleSheetService.updateTaxExpertBookingSheet(taxExpertBookingInfo),
    ]);
    res.status(httpStatus.CREATED).send(taxExpertBookingInfo);
  }
);

const getTaxExpertBookings = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const filters = filterObject(req.query, ["referenceNumber"]);
    const options = filterObject(req.query, ["sortBy", "limit", "page"]);

    if (filters.referenceNumber) {
      filters.referenceNumber = {
        $regex: `^${filters.referenceNumber}`,
        $options: "i",
      };
    }

    const result = await taxationService.queryTaxExpertBookings(
      filters,
      options
    );
    res.status(httpStatus.CREATED).send(result);
  }
);

const getTaxExpertBookingById = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const taxExpertBookingDoc = await taxationService.getTaxExpertBookingById(
      req.params.taxExpertBookingId
    );

    if (!taxExpertBookingDoc) {
      throw new ApiError(httpStatus.NOT_FOUND, "No booking found");
    }

    res.status(httpStatus.OK).send(taxExpertBookingDoc);
  }
);

const updateTaxExpertBookingWorkflowById = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const taxExpertBookingDoc =
      await taxationService.updateTaxExpertBookingWorkflowById(
        req.params.taxExpertBookingId,
        req.body
      );

    res.status(httpStatus.OK).send(taxExpertBookingDoc);
  }
);

const updateTaxExpertBookingPaymentById = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const taxExpertBookingDoc =
      await taxationService.updateTaxExpertBookingPaymentById(
        req.params.taxExpertBookingId,
        req.body
      );

    res.status(httpStatus.OK).send(taxExpertBookingDoc);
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
};
