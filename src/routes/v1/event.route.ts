import express from "express";

import {
  authenticate,
  optionalAuthenticate,
  validate,
} from "../../middlewares";
import { UserRightEnum } from "../../lib/enums";
import { eventController } from "../../controllers";
import { eventValidation } from "../../validations";

const router = express.Router();

router
  .route("/")
  .get(
    authenticate(UserRightEnum.GET_EVENTS),
    validate(eventValidation.getEvents),
    eventController.getEvents
  )
  .post(
    authenticate(UserRightEnum.MANAGE_EVENTS),
    validate(eventValidation.createEvent),
    eventController.createEvent
  );

router
  .route("/public")
  .get(
    validate(eventValidation.getPublicEvents),
    eventController.getPublicEvents
  );

router
  .route("/public/:eventSlug")
  .get(
    validate(eventValidation.getPublicEventBySlug),
    eventController.getPublicEventBySlug
  );

router
  .route("/public/:eventSlug/checkout")
  .post(
    optionalAuthenticate(),
    validate(eventValidation.checkoutEventTickets),
    eventController.checkoutEventTickets
  );

router
  .route("/public/:eventSlug/free-reserve")
  .post(
    optionalAuthenticate(),
    validate(eventValidation.reserveFreeEvent),
    eventController.reserveFreeEvent
  );

router
  .route("/bookings")
  .get(
    authenticate(UserRightEnum.GET_EVENT_BOOKINGS),
    validate(eventValidation.getEventBookings),
    eventController.getEventBookings
  );

router
  .route("/bookings/tickets/verify")
  .post(
    authenticate(UserRightEnum.MANAGE_EVENT_BOOKINGS),
    validate(eventValidation.verifyEventTicketById),
    eventController.verifyEventTicketById
  );

router
  .route("/bookings/tickets/:eventTicketId/status")
  .patch(
    authenticate(UserRightEnum.MANAGE_EVENT_BOOKINGS),
    validate(eventValidation.changeEventTicketStatusById),
    eventController.changeEventTicketStatusById
  );

router
  .route("/bookings/:eventBookingId")
  .get(
    authenticate(UserRightEnum.GET_EVENT_BOOKINGS),
    validate(eventValidation.getEventBookingById),
    eventController.getEventBookingById
  );

router
  .route("/bookings/:eventBookingId/payment")
  .patch(
    authenticate(UserRightEnum.MANAGE_EVENT_BOOKINGS),
    validate(eventValidation.changeEventBookingPaymentById),
    eventController.changeEventBookingPaymentById
  );

router
  .route("/:eventId")
  .get(
    authenticate(UserRightEnum.GET_EVENTS),
    validate(eventValidation.getEventById),
    eventController.getEventById
  )
  .patch(
    authenticate(UserRightEnum.GET_EVENTS),
    validate(eventValidation.updateEventById),
    eventController.updateEventById
  );

router
  .route("/:eventId/status")
  .patch(
    authenticate(UserRightEnum.MANAGE_EVENTS),
    validate(eventValidation.changeEventStatusById),
    eventController.changeEventStatusById
  );

router
  .route("/:eventId/feature")
  .patch(
    authenticate(UserRightEnum.MANAGE_EVENTS),
    validate(eventValidation.featureEventById),
    eventController.featureEventById
  );

router
  .route("/:eventId/book")
  .post(
    authenticate(UserRightEnum.MANAGE_EVENT_BOOKINGS),
    validate(eventValidation.createEventBookingByAdmin),
    eventController.createEventBookingByAdmin
  );

export default router;
