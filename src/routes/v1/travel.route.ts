import express from "express";

import { travelController } from "../../controllers";
import { travelValidation } from "../../validations";
import { validate, authenticate } from "../../middlewares";
import { UserRightEnum } from "../../lib/enums";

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
    validate(travelValidation.getTravelFlightDeals),
    travelController.getTravelFlightDeals
  )
  .post(
    authenticate(UserRightEnum.MANAGE_FLIGHT_DEALS),
    validate(travelValidation.createTravelFlightDeal),
    travelController.createTravelFlightDeal
  );

router
  .route("/flight-deals/:flightDealId")
  .get(
    validate(travelValidation.getTravelFlightDeal),
    travelController.getTravelFlightDeal
  )
  .patch(
    authenticate(UserRightEnum.MANAGE_FLIGHT_DEALS),
    validate(travelValidation.updateTravelFlightDeal),
    travelController.updateTravelFlightDeal
  );

export default router;
