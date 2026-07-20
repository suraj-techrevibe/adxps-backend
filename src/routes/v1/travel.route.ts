import express from "express";

import {
  validate,
  authenticate,
  optionalAuthenticate,
} from "../../middlewares";
import { UserRightEnum } from "../../lib/enums";
import { travelController } from "../../controllers";
import { travelValidation } from "../../validations";

const router = express.Router();

router
  .route("/flight-bookings")
  .get(
    authenticate(UserRightEnum.GET_TRAVEL_FLIGHT_BOOKINGS),
    validate(travelValidation.getTravelFlightBookings),
    travelController.getTravelFlightBookings
  )
  .post(
    optionalAuthenticate(),
    validate(travelValidation.createTravelFlightBooking),
    travelController.createTravelFlightBooking
  );

router
  .route("/flight-bookings/:flightBookingId")
  .get(
    authenticate(UserRightEnum.GET_TRAVEL_FLIGHT_BOOKINGS),
    validate(travelValidation.getTravelFlightBookingById),
    travelController.getTravelFlightBookingById
  )
  .delete(
    authenticate(UserRightEnum.MANAGE_TRAVEL_FLIGHT_BOOKINGS),
    validate(travelValidation.deleteTravelFlightBookingById),
    travelController.deleteTravelFlightBooking
  );

router
  .route("/flight-bookings/:flightBookingId/workflow")
  .patch(
    authenticate(UserRightEnum.MANAGE_TRAVEL_FLIGHT_BOOKINGS),
    validate(travelValidation.updateTravelFlightBookingWorkflowById),
    travelController.updateTravelFlightBookingWorkflowById
  );

router
  .route("/flight-bookings/:flightBookingId/payment")
  .patch(
    authenticate(UserRightEnum.MANAGE_TRAVEL_FLIGHT_BOOKINGS),
    validate(travelValidation.updateTravelFlightBookingPaymentById),
    travelController.updateTravelFlightBookingPaymentById
  );

router
  .route("/package-bookings")
  .get(
    authenticate(UserRightEnum.GET_TRAVEL_PACKAGE_BOOKINGS),
    validate(travelValidation.getTravelPackageBookings),
    travelController.getTravelPackageBookings
  )
  .post(
    optionalAuthenticate(),
    validate(travelValidation.createTravelPackageBooking),
    travelController.createTravelPackageBooking
  );

router
  .route("/package-bookings/:packageBookingId")
  .get(
    authenticate(UserRightEnum.GET_TRAVEL_PACKAGE_BOOKINGS),
    validate(travelValidation.getTravelPackageBookingById),
    travelController.getTravelPackageBookingById
  )
  .delete(
    authenticate(UserRightEnum.MANAGE_TRAVEL_PACKAGE_BOOKINGS),
    validate(travelValidation.deleteTravelPackageBookingById),
    travelController.deleteTravelPackageBooking
  );

router
  .route("/package-bookings/:packageBookingId/workflow")
  .patch(
    authenticate(UserRightEnum.MANAGE_TRAVEL_PACKAGE_BOOKINGS),
    validate(travelValidation.updateTravelPackageBookingWorkflowById),
    travelController.updateTravelPackageBookingWorkflowById
  );

router
  .route("/package-bookings/:packageBookingId/payment")
  .patch(
    authenticate(UserRightEnum.MANAGE_TRAVEL_PACKAGE_BOOKINGS),
    validate(travelValidation.updateTravelPackageBookingPaymentById),
    travelController.updateTravelPackageBookingPaymentById
  );

router
  .route("/flight-deals")
  .get(
    authenticate(UserRightEnum.GET_TRAVEL_FLIGHT_DEALS),
    validate(travelValidation.getTravelFlightDeals),
    travelController.getTravelFlightDeals
  )
  .post(
    authenticate(UserRightEnum.MANAGE_TRAVEL_FLIGHT_DEALS),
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
    authenticate(UserRightEnum.GET_TRAVEL_FLIGHT_DEALS),
    validate(travelValidation.getTravelFlightDeal),
    travelController.getTravelFlightDeal
  )
  .patch(
    authenticate(UserRightEnum.MANAGE_TRAVEL_FLIGHT_DEALS),
    validate(travelValidation.updateTravelFlightDeal),
    travelController.updateTravelFlightDeal
  )
  .delete(
    authenticate(UserRightEnum.MANAGE_TRAVEL_FLIGHT_DEALS),
    validate(travelValidation.deleteTravelFlightDealById),
    travelController.deleteTravelFlightDeal
  );

router
  .route("/flight-deals/:flightDealId/status")
  .patch(
    authenticate(UserRightEnum.MANAGE_TRAVEL_FLIGHT_DEALS),
    validate(travelValidation.changeTravelFlightDealStatus),
    travelController.changeTravelFlightDealStatus
  );

export default router;
