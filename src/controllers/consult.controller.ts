import express from "express";
import httpStatus from "http-status";

import {
  consultService,
  emailService,
  googleSheetService,
  telegramService,
} from "../services";
import { catchAsync } from "../utils/catchAsync";

const createConsultAppointmentBooking = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const consultAppointmentBookingInfo =
      await consultService.createConsultAppointmentBooking(req.body);
    await Promise.allSettled([
      emailService.sendConsultAppointmentBookingReportEmail(
        consultAppointmentBookingInfo
      ),
      emailService.sendConsultAppointmentBookingConfirmationEmail(
        consultAppointmentBookingInfo
      ),
      googleSheetService.updateConsultAppointmentBookingSheet(
        consultAppointmentBookingInfo
      ),
      telegramService.sendConsultAppointmentBookingMessage(
        consultAppointmentBookingInfo
      ),
    ]);
    res.status(httpStatus.CREATED).send(consultAppointmentBookingInfo);
  }
);

const createConsultInstructorBooking = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const consultInstructorBookingInfo =
      await consultService.createConsultInstructorBooking(req.body);
    await Promise.allSettled([
      emailService.sendConsultInstructorBookingReportEmail(
        consultInstructorBookingInfo
      ),
      emailService.sendConsultInstructorBookingConfirmationEmail(
        consultInstructorBookingInfo
      ),
      googleSheetService.updateConsultInstructorBookingSheet(
        consultInstructorBookingInfo
      ),
      telegramService.sendConsultInstructorBookingMessage(
        consultInstructorBookingInfo
      ),
    ]);
    res.status(httpStatus.CREATED).send(consultInstructorBookingInfo);
  }
);

const submitConsultInquiry = catchAsync(
  async (req: express.Request, res: express.Response) => {
    await Promise.allSettled([
      emailService.sendConsultInquiryEmail(req.body),
      googleSheetService.updateConsultInquirySheet(req.body),
    ]);
    res.status(httpStatus.CREATED).send({
      message: "Your contact form has been sent successfully.",
    });
  }
);

export {
  createConsultAppointmentBooking,
  createConsultInstructorBooking,
  submitConsultInquiry,
};
