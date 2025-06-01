import express from "express";
import httpStatus from "http-status";

import { catchAsync } from "../utils/catchAsync";
import { taxationService, emailService, googleSheetService } from "../services";

const createTaxation = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const taxation = await taxationService.createTaxation(req.body);
    await Promise.allSettled([
      emailService.sendTaxationReportEmail(taxation),
      emailService.sendTaxationConfirmationEmail(taxation),
      googleSheetService.updateTaxationSheet(taxation),
    ]);
    res.status(httpStatus.CREATED).send(taxation);
  }
);

export { createTaxation };
