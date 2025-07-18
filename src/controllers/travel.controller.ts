import express from "express";
import httpStatus from "http-status";

import {
  emailService,
  googleSheetService,
  travelService,
  telegramService,
} from "../services";
import { catchAsync } from "../utils/catchAsync";

const createTravelFlightBooking = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const travelFlightBookingInfo =
      await travelService.createTravelFlightBooking(req.body);
    await Promise.allSettled([
      emailService.sendTravelFlightBookingReportEmail(travelFlightBookingInfo),
      emailService.sendTravelFlightBookingConfirmationEmail(
        travelFlightBookingInfo
      ),
      googleSheetService.updateTravelFlightBookingSheet(
        travelFlightBookingInfo
      ),
      telegramService.sendTravelFlightBookingMessage(travelFlightBookingInfo),
    ]);
    res.status(httpStatus.CREATED).send(travelFlightBookingInfo);
  }
);

const createTravelPackageBooking = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const travelPackageBookingInfo =
      await travelService.createTravelPackageBooking(req.body);
    await Promise.allSettled([
      emailService.sendTravelPackageBookingReportEmail(
        travelPackageBookingInfo
      ),
      emailService.sendTravelPackageBookingConfirmationEmail(
        travelPackageBookingInfo
      ),
      googleSheetService.updateTravelPackageBookingSheet(
        travelPackageBookingInfo
      ),
      telegramService.sendTravelPackageBookingMessage(travelPackageBookingInfo),
    ]);
    res.status(httpStatus.CREATED).send(travelPackageBookingInfo);
  }
);

const submitTravelContact = catchAsync(
  async (req: express.Request, res: express.Response) => {
    await Promise.allSettled([
      emailService.sendTravelContactEmail(req.body),
      telegramService.sendTravelContactMessage(req.body),
    ]);
    res.status(httpStatus.CREATED).send({
      message: "Your contact form has been sent successfully.",
    });
  }
);

export {
  createTravelFlightBooking,
  createTravelPackageBooking,
  submitTravelContact,
};
