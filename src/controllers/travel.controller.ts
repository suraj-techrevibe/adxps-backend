import express from "express";
import httpStatus from "http-status";

import { travelService } from "../services";
import { catchAsync } from "../utils/catchAsync";

const createTravelFlightBooking = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const travlFlightBookingInfo =
      await travelService.createTravelFlightBooking(req.body);
    res.status(httpStatus.CREATED).send(travlFlightBookingInfo);
  }
);

export { createTravelFlightBooking };
