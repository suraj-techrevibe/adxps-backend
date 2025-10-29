import express from "express";

import { UserRightEnum } from "../../lib/enums";
import { travelController } from "../../controllers";
import { travelValidation } from "../../validations";
import { validate, authenticate } from "../../middlewares";

const router = express.Router();

router
  .route("/flight-booking")
  .post(
    validate(travelValidation.createTravelFlightBooking),
    travelController.createTravelFlightBooking
  );

router
  .route("/package-booking")
  .post(
    validate(travelValidation.createTravelPackageBooking),
    travelController.createTravelPackageBooking
  );

router
  .route("/contact")
  .post(
    validate(travelValidation.submitTravelContact),
    travelController.submitTravelContact
  );

router
  .route("/flight-deals")
  .get(
    authenticate(UserRightEnum.GET_FLIGHT_DEALS),
    validate(travelValidation.getTravelFlightDeals),
    travelController.getTravelFlightDeals
  )
  .post(
    authenticate(UserRightEnum.MANAGE_FLIGHT_DEALS),
    validate(travelValidation.createTravelFlightDeal),
    travelController.createTravelFlightDeal
  );

router
  .route("/flight-deals/public")
  .get(
    validate(travelValidation.getPublicTravelFlightDeals),
    travelController.getPublicTravelFlightDeals
  );

router
  .route("/flight-deals/public/:flightDealId")
  .get(
    validate(travelValidation.getPublicTravelFlightDeal),
    travelController.getPublicTravelFlightDeal
  );

router
  .route("/flight-deals/:flightDealId")
  .get(
    authenticate(UserRightEnum.GET_FLIGHT_DEALS),
    validate(travelValidation.getTravelFlightDeal),
    travelController.getTravelFlightDeal
  )
  .patch(
    authenticate(UserRightEnum.MANAGE_FLIGHT_DEALS),
    validate(travelValidation.updateTravelFlightDeal),
    travelController.updateTravelFlightDeal
  );

router
  .route("/flight-deals/:flightDealId/status")
  .patch(
    authenticate(UserRightEnum.MANAGE_FLIGHT_DEALS),
    validate(travelValidation.changeTravelFlightDealStatus),
    travelController.changeTravelFlightDealStatus
  );

export default router;
