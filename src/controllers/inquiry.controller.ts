import express from "express";
import httpStatus from "http-status";

import { catchAsync } from "../utils/catchAsync";
import {
  emailService,
  googleSheetService,
  telegramService,
  contactSubmissionService,
} from "../services";
import { ContactModuleEnum } from "../models/contactSubmission.model";

const dispatchGeneralInquiry = catchAsync(
  async (req: express.Request, res: express.Response) => {
    await Promise.allSettled([
      emailService.sendGeneralInquiryEmail(req.body),
      contactSubmissionService.createContactSubmission(
        { ...req.body, module: ContactModuleEnum.CORE },
        null
      ),
    ]);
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

const dispatchTravelInquiry = catchAsync(
  async (req: express.Request, res: express.Response) => {
    await Promise.allSettled([
      emailService.sendTravelInquiryEmail(req.body),
      telegramService.sendTravelInquiryMessage(req.body),
    ]);
    res.status(httpStatus.CREATED).send({
      message: "Your contact form has been sent successfully.",
    });
  }
);

const dispatchConsultInquiry = catchAsync(
  async (req: express.Request, res: express.Response) => {
    await Promise.allSettled([
      emailService.sendConsultInquiryEmail(req.body),
      googleSheetService.updateConsultInquirySheet(req.body),
      telegramService.sendConsultInquiryMessage(req.body),
    ]);
    res.status(httpStatus.CREATED).send({
      message: "Your contact form has been sent successfully.",
    });
  }
);

export {
  dispatchGeneralInquiry,
  dispatchMortgageBrokerInquiry,
  dispatchTravelInquiry,
  dispatchConsultInquiry,
};
