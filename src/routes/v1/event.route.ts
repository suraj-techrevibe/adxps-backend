import express from "express";

import { eventController } from "../../controllers";
import { eventValidation } from "../../validations";
import { authenticate, validate } from "../../middlewares";

const router = express.Router();

router
  .route("/")
  .get(
    authenticate("getEvents"),
    validate(eventValidation.getEvents),
    eventController.getEvents
  )
  .post(
    authenticate("manageEvents"),
    validate(eventValidation.createEvent),
    eventController.createEvent
  );

router
  .route("/public")
  .get(
    validate(eventValidation.getPublishedEvents),
    eventController.getPublicEvents
  );

router
  .route("/public/:eventSlug")
  .get(
    validate(eventValidation.getPublishedEventBySlug),
    eventController.getPublicEventBySlug
  );

router
  .route("/public/:eventSlug/checkout")
  .post(
    validate(eventValidation.checkoutEventTickets),
    eventController.checkoutEventTickets
  );

router
  .route("/bookings")
  .get(
    authenticate("getEventBookings"),
    validate(eventValidation.getEventBookings),
    eventController.getEventBookings
  );

router
  .route("/bookings/:eventBookingId")
  .get(
    authenticate("getEventBookings"),
    validate(eventValidation.getEventBookingById),
    eventController.getEventBookingById
  );

router
  .route("/:eventId")
  .get(
    authenticate("getEvents"),
    validate(eventValidation.getEventById),
    eventController.getEventById
  )
  .patch(
    authenticate("manageEvents"),
    validate(eventValidation.updateEventById),
    eventController.updateEventById
  );

router
  .route("/:eventId/status")
  .patch(
    authenticate("manageEvents"),
    validate(eventValidation.changeEventStatusById),
    eventController.changeEventStatusById
  );

export default router;
