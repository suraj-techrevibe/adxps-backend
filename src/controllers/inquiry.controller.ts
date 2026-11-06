import express from "express";
import httpStatus from "http-status";

import { catchAsync } from "../utils/catchAsync";
import {
  contactSubmissionService,
} from "../services";
import { ContactModuleEnum } from "../models/contactSubmission.model";

import {
  dispatchDomainEmail,
  dispatchGoogleSheetUpdate,
  dispatchTelegramNotification,
} from "../queues/queues";

const dispatchGeneralInquiry = catchAsync(
  async (req: express.Request, res: express.Response) => {
    await Promise.all([
      dispatchDomainEmail("inquiry", { type: "general", data: req.body }),
      contactSubmissionService.createContactSubmission(
        { ...req.body, module: ContactModuleEnum.CORE },
        // Attribution comes from auth (optionalAuthenticate), never the body.
        (req.user as { id?: string } | null)?.id ?? null
      ),
    ]);
    res.status(httpStatus.CREATED).send({
      message: "Your inquiry has been sent successfully.",
    });
  }
);

const dispatchMortgageBrokerInquiry = catchAsync(
  async (req: express.Request, res: express.Response) => {
    await Promise.all([
      dispatchDomainEmail("inquiry", { type: "mortgage", data: req.body }),
      dispatchGoogleSheetUpdate({
        sheet: "mortgage-broker-inquiry",
        data: req.body,
      }),
    ]);
    res.status(httpStatus.CREATED).send({
      message: "Your inquiry has been sent successfully.",
    });
  }
);

const dispatchTravelInquiry = catchAsync(
  async (req: express.Request, res: express.Response) => {
    await Promise.all([
      dispatchDomainEmail("inquiry", { type: "travel", data: req.body }),
      dispatchTelegramNotification({
        type: "travel",
        subType: "inquiry",
        data: req.body,
      }),
    ]);
    res.status(httpStatus.CREATED).send({
      message: "Your contact form has been sent successfully.",
    });
  }
);

const dispatchConsultInquiry = catchAsync(
  async (req: express.Request, res: express.Response) => {
    await Promise.all([
      dispatchDomainEmail("inquiry", { type: "consult", data: req.body }),
      dispatchGoogleSheetUpdate({
        sheet: "consult-inquiry",
        data: req.body,
      }),
      dispatchTelegramNotification({
        type: "consult",
        subType: "inquiry",
        data: req.body,
      }),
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
