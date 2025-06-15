import express from "express";
import httpStatus from "http-status";

import { emailService } from "../services";
import { catchAsync } from "../utils/catchAsync";

const dispatchInquiry = catchAsync(
  async (req: express.Request, res: express.Response) => {
    await emailService.sendInquiryEmail(req.body),
      res.status(httpStatus.CREATED).send({
        message: "Your inquiry has been sent successfully.",
      });
  }
);

export { dispatchInquiry };
