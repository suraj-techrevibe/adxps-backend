import express from "express";
import httpStatus from "http-status";

import {
  emailService,
  googleSheetService,
  travelService,
  telegramService,
} from "../services";
import { ApiError } from "../utils/apiError";
import { catchAsync } from "../utils/catchAsync";
import { FlightDealStatusEnum } from "../lib/enums";
import { filterObject } from "../utils/filterObject";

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

const submitTravelInquiry = catchAsync(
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

const getTravelFlightDeals = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const filter = filterObject(req.query, [
      "travelType",
      "ticketCategory",
      "status",
    ]);
    const options = filterObject(req.query, ["sortBy", "limit", "page"]);

    const result = await travelService.queryTravelFlightDeals(filter, options);
    res.status(httpStatus.OK).send(result);
  }
);

const getTravelFlightDeal = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const travelFlightDeal = await travelService.getTravelFlightDealById(
      req.params.flightDealId
    );

    if (!travelFlightDeal) {
      throw new ApiError(httpStatus.NOT_FOUND, "No flight deal found");
    }

    res.status(httpStatus.OK).send(travelFlightDeal);
  }
);

const getPublicTravelFlightDeals = catchAsync(
  async (req: express.Request, res: express.Response) => {
    let filter = filterObject(req.query, ["travelType", "ticketCategory"]);
    filter = { ...filter, status: FlightDealStatusEnum.PUBLISHED };

    const options = filterObject(req.query, ["sortBy", "limit", "page"]);

    const result = await travelService.queryTravelFlightDeals(filter, options);
    res.status(httpStatus.OK).send(result);
  }
);

const getPublicTravelFlightDeal = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const travelFlightDeal = await travelService.getTravelFlightDealById(
      req.params.flightDealId
    );

    if (!travelFlightDeal) {
      throw new ApiError(httpStatus.NOT_FOUND, "No flight deal found");
    }

    if (travelFlightDeal.status !== FlightDealStatusEnum.PUBLISHED) {
      throw new ApiError(httpStatus.FORBIDDEN, "Flight is not published");
    }

    res.status(httpStatus.OK).send(travelFlightDeal);
  }
);

const createTravelFlightDeal = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const travelFlightDeal = await travelService.createTravelFlightDeal(
      req.body
    );
    res.status(httpStatus.CREATED).send(travelFlightDeal);
  }
);

const updateTravelFlightDeal = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const travelFlightDeal = await travelService.updateTravelFlightDealById(
      req.params.flightDealId,
      req.body
    );

    if (!travelFlightDeal) {
      throw new ApiError(httpStatus.NOT_FOUND, "No flight deal found");
    }

    res.status(httpStatus.OK).send(travelFlightDeal);
  }
);

const changeTravelFlightDealStatus = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const travelFlightDeal =
      await travelService.changeTravelFlightDealStatusById(
        req.params.flightDealId,
        req.body
      );

    if (!travelFlightDeal) {
      throw new ApiError(httpStatus.NOT_FOUND, "No flight deal found");
    }

    res.status(httpStatus.OK).send(travelFlightDeal);
  }
);

export {
  createTravelFlightBooking,
  createTravelPackageBooking,
  submitTravelInquiry,
  getTravelFlightDeals,
  getTravelFlightDeal,
  getPublicTravelFlightDeals,
  getPublicTravelFlightDeal,
  createTravelFlightDeal,
  updateTravelFlightDeal,
  changeTravelFlightDealStatus,
};
