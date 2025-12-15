import express from "express";
import httpStatus from "http-status";

import { emailService, googleSheetService } from "../services";
import { catchAsync } from "../utils/catchAsync";

const dispatchGeneralInquiry = catchAsync(
  async (req: express.Request, res: express.Response) => {
    await emailService.sendGeneralInquiryEmail(req.body);
    res.status(httpStatus.CREATED).send({
      message: "Your inquiry has been sent successfully.",
    });
  }
);

const dispatchMortgageBrokerInquiry = catchAsync(
  async (req: express.Request, res: express.Response) => {
    await Promise.allSettled([
      emailService.sendMortgageBrokerInquiryEmail(req.body),
      googleSheetService.updateMortgageBrokerInquirySheet(req.body),
    ]);
    res.status(httpStatus.CREATED).send({
      message: "Your inquiry has been sent successfully.",
    });
  }
);

export { dispatchGeneralInquiry, dispatchMortgageBrokerInquiry };
