import express from "express";
import httpStatus from "http-status";

import { catchAsync } from "../utils/catchAsync";
import { emailService, googleSheetService, travelService } from "../services";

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
    ]);
    res.status(httpStatus.CREATED).send(travelPackageBookingInfo);
  }
);

export { createTravelFlightBooking, createTravelPackageBooking };
