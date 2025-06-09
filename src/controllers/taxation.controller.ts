import express from "express";
import httpStatus from "http-status";

import { catchAsync } from "../utils/catchAsync";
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

export { createTaxFiling };
