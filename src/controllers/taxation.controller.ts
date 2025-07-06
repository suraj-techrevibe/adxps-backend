import express from "express";
import httpStatus from "http-status";

import {
  taxationService,
  emailService,
  googleSheetService,
  telegramService,
} from "../services";
import { catchAsync } from "../utils/catchAsync";

const createTaxFiling = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const taxFilingInfo = await taxationService.createTaxFiling(req.body);
    await Promise.allSettled([
      emailService.sendTaxFilingReportEmail(taxFilingInfo),
      emailService.sendTaxFilingConfirmationEmail(taxFilingInfo),
      googleSheetService.updateTaxFilingSheet(taxFilingInfo),
      telegramService.sendTaxFilingMessage(taxFilingInfo),
    ]);
    res.status(httpStatus.CREATED).send(taxFilingInfo);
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
      telegramService.sendTaxExpertBookingMessage(taxExpertBookingInfo),
    ]);
    res.status(httpStatus.CREATED).send(taxExpertBookingInfo);
  }
);

export { createTaxFiling, createTaxExpertBooking };
