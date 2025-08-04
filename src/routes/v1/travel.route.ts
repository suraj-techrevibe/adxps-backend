import express from "express";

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
    validate(travelValidation.getTravelFlightDeals),
    travelController.getTravelFlightDeals
  )
  .post(
    authenticate("manageFlightDeals"),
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
    authenticate("manageFlightDeals"),
    validate(travelValidation.updateTravelFlightDeal),
    travelController.updateTravelFlightDeal
  );

export default router;
