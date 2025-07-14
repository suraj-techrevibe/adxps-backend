import express from "express";
import httpStatus from "http-status";

import { catchAsync } from "../utils/catchAsync";
import {
  consultService,
  emailService,
  googleSheetService,
  telegramService,
} from "../services";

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

export { createConsultAppointmentBooking };
