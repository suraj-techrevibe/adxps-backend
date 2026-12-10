import express from "express";

import {
  authenticate,
  authenticateEvent,
  optionalAuthenticate,
  validate,
} from "../../middlewares";
import { UserRightEnum } from "../../lib/enums";
import { eventController, eventPromotionController } from "../../controllers";
import { eventPromotionValidation, eventValidation } from "../../validations";
import { createRateLimiter, defaultLimiter } from "../../middlewares/rateLimit.middleware";

const router = express.Router();

router
  .route("/")
  .get(
    authenticateEvent("EVENT_VIEW", UserRightEnum.GET_EVENTS, false, true),
    validate(eventValidation.getEvents),
    eventController.getEvents
  )
  .post(
    authenticateEvent("EVENT_EDIT", UserRightEnum.MANAGE_EVENTS, true),
    validate(eventValidation.createEvent),
    eventController.createEvent
  );

router.get(
  "/teams",
  authenticateEvent("EVENT_VIEW", UserRightEnum.GET_EVENTS, false, true),
  eventController.getEventTeams
);

router
  .route("/public")
  .get(
    defaultLimiter,
    validate(eventValidation.getPublicEvents),
    eventController.getPublicEvents
  );

router
  .route("/public/gallery")
  .get(
    defaultLimiter,
    validate(eventValidation.getPublicEventGalleryImages),
    eventController.getPublicEventGalleryImages
  );

router
  .route("/public/:eventSlug")
  .get(
    defaultLimiter,
    validate(eventValidation.getPublicEventBySlug),
    eventController.getPublicEventBySlug
  );

router
  .route("/public/:eventSlug/checkout")
  .post(
    createRateLimiter(10, 15),
    optionalAuthenticate(),
    validate(eventValidation.checkoutEventTickets),
    eventController.checkoutEventTickets
  );

router.post(
  "/public/:eventSlug/promotions/validate",
  defaultLimiter,
  optionalAuthenticate(),
  validate(eventPromotionValidation.validatePromotion),
  eventPromotionController.validatePromotion
);

router.get(
  "/promotions",
  authenticateEvent("EVENT_VIEW", UserRightEnum.GET_EVENTS, false, true),
  validate(eventPromotionValidation.listPromotions),
  eventPromotionController.listPromotions
);

router.get(
  "/promotions/analytics",
  authenticateEvent("EVENT_VIEW", UserRightEnum.GET_EVENTS, false, true),
  eventPromotionController.getPromotionAnalytics
);

router
  .route("/:eventId/promotions")
  .post(
    authenticateEvent("EVENT_EDIT", UserRightEnum.MANAGE_EVENTS),
    validate(eventPromotionValidation.createPromotion),
    eventPromotionController.createPromotion
  );

router
  .route("/:eventId/promotions/:promotionId")
  .get(
    authenticateEvent("EVENT_VIEW", UserRightEnum.GET_EVENTS),
    validate(eventPromotionValidation.getPromotion),
    eventPromotionController.getPromotion
  )
  .patch(
    authenticateEvent("EVENT_EDIT", UserRightEnum.MANAGE_EVENTS),
    validate(eventPromotionValidation.updatePromotion),
    eventPromotionController.updatePromotion
  );

router.patch(
  "/:eventId/promotions/:promotionId/status",
  authenticateEvent("EVENT_EDIT", UserRightEnum.MANAGE_EVENTS),
  validate(eventPromotionValidation.changePromotionStatus),
  eventPromotionController.changePromotionStatus
);

router
  .route("/public/:eventSlug/free-reserve")
  .post(
    createRateLimiter(10, 15),
    optionalAuthenticate(),
    validate(eventValidation.reserveFreeEvent),
    eventController.reserveFreeEvent
  );

router
  .route("/public/callback/success")
  .get(defaultLimiter, eventController.customPriceCallbackSuccess);

router
  .route("/public/callback/cancel")
  .get(defaultLimiter, eventController.customPriceCallbackCancel);

router
  .route("/public/:eventSlug/custom-checkout")
  .post(
    createRateLimiter(10, 15),
    optionalAuthenticate(),
    validate(eventValidation.createCustomPriceCheckout),
    eventController.createCustomPriceCheckout
  );

router
  .route("/public/tickets/:ticketToken")
  .get(defaultLimiter, eventController.getPublicTicket);

// Event Gallery Image CRUD
router
  .route("/gallery")
  .get(
    authenticateEvent("EVENT_VIEW", UserRightEnum.GET_EVENTS),
    validate(eventValidation.getEventGalleryImages),
    eventController.getEventGalleryImages
  )
  .post(
    authenticate(UserRightEnum.MANAGE_EVENTS),
    validate(eventValidation.addEventGalleryImage),
    eventController.addEventGalleryImage
  );

router
  .route("/gallery/reorder")
  .patch(
    authenticate(UserRightEnum.MANAGE_EVENTS),
    validate(eventValidation.reorderEventGalleryImages),
    eventController.reorderEventGalleryImages
  );

router
  .route("/gallery/:imageId")
  .patch(
    authenticate(UserRightEnum.MANAGE_EVENTS),
    validate(eventValidation.updateEventGalleryImageById),
    eventController.updateEventGalleryImageById
  )
  .delete(
    authenticate(UserRightEnum.MANAGE_EVENTS),
    validate(eventValidation.deleteEventGalleryImageById),
    eventController.deleteEventGalleryImageById
  );

router
  .route("/gallery/:imageId/reorder")
  .patch(
    authenticate(UserRightEnum.MANAGE_EVENTS),
    validate(eventValidation.reorderEventGalleryImageById),
    eventController.reorderEventGalleryImageById
  );

router
  .route("/bookings")
  .get(
    authenticateEvent(
      "EVENT_VIEW_BOOKINGS",
      UserRightEnum.GET_EVENT_BOOKINGS,
      false,
      true
    ),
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
  )
  .delete(
    authenticate(UserRightEnum.MANAGE_EVENT_BOOKINGS),
    validate(eventValidation.deleteEventBookingById),
    eventController.deleteEventBooking
  );

router
  .route("/bookings/:eventBookingId/payment")
  .patch(
    authenticate(UserRightEnum.MANAGE_EVENT_BOOKINGS),
    validate(eventValidation.changeEventBookingPaymentById),
    eventController.changeEventBookingPaymentById
  );

router
  .route("/contact-messages")
  .post(
    validate(eventValidation.CreateContactMessageSchema),
    eventController.createContactMessage
  )
  .get(
    authenticate(UserRightEnum.GET_EVENT_BOOKINGS),
    validate(eventValidation.getContactMessages),
    eventController.getContactMessages
  );

router
  .route("/contact-messages/:contactMessageId")
  .delete(
    authenticate(UserRightEnum.MANAGE_EVENT_CONTACT_MESSAGES),
    validate(eventValidation.deleteEventContactMessageById),
    eventController.deleteContactMessage
  );

router
  .route("/:eventId")
  .get(
    authenticateEvent("EVENT_VIEW", UserRightEnum.GET_EVENTS),
    validate(eventValidation.getEventById),
    eventController.getEventById
  )
  .patch(
    // Editing is a write operation: keep upstream's event-scoped gate but
    // require MANAGE_EVENTS rather than the read-only GET_EVENTS.
    authenticateEvent("EVENT_EDIT", UserRightEnum.MANAGE_EVENTS),
    validate(eventValidation.updateEventById),
    eventController.updateEventById
  )
  .delete(
    authenticateEvent("EVENT_ARCHIVE", UserRightEnum.MANAGE_EVENTS),
    validate(eventValidation.deleteEventById),
    eventController.deleteEvent
  );

router
  .route("/:eventId/status")
  .patch(
    authenticateEvent("EVENT_EDIT", UserRightEnum.MANAGE_EVENTS),
    validate(eventValidation.changeEventStatusById),
    eventController.changeEventStatusById
  );

router
  .route("/:eventId/submit-review")
  .patch(
    authenticateEvent("EVENT_SUBMIT_REVIEW", UserRightEnum.MANAGE_EVENTS),
    eventController.submitEventForReview
  );

router
  .route("/:eventId/approve")
  .patch(
    authenticate(UserRightEnum.MANAGE_EVENTS),
    eventController.approveEvent
  );

router
  .route("/:eventId/reject")
  .patch(
    authenticate(UserRightEnum.MANAGE_EVENTS),
    eventController.rejectEvent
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
    authenticateEvent(
      "EVENT_MANAGE_GUESTS",
      UserRightEnum.MANAGE_EVENT_BOOKINGS
    ),
    validate(eventValidation.createEventBookingByAdmin),
    eventController.createEventBookingByAdmin
  );

// Event User Management
router
  .route("/:eventId/access")
  .get(
    authenticateEvent("EVENT_VIEW", UserRightEnum.GET_EVENTS),
    validate(eventValidation.getEventById),
    eventController.getEventAccess
  );

router
  .route("/:eventId/invite-guest")
  .post(
    authenticateEvent(
      "EVENT_MANAGE_GUESTS",
      UserRightEnum.MANAGE_EVENT_BOOKINGS
    ),
    validate(eventValidation.inviteGuest),
    eventController.inviteGuestToEvent
  );

router
  .route("/:eventId/management-users")
  .get(
    authenticateEvent("EVENT_VIEW", UserRightEnum.VIEW_EVENT_USERS),
    validate(eventValidation.getEventManagementUsers),
    eventController.getEventManagementUsers
  )
  .post(
    authenticateEvent("EVENT_MANAGE_MEMBERS", UserRightEnum.ASSIGN_EVENT_USERS),
    validate(eventValidation.assignUserToEvent),
    eventController.assignUserToEvent
  );

router
  .route("/:eventId/management-users/invite")
  .post(
    authenticateEvent("EVENT_MANAGE_MEMBERS", UserRightEnum.ASSIGN_EVENT_USERS),
    validate(eventValidation.inviteUserToEvent),
    eventController.inviteUserToEvent
  );

router
  .route("/:eventId/management-users/:userId")
  .delete(
    authenticateEvent("EVENT_MANAGE_MEMBERS", UserRightEnum.ASSIGN_EVENT_USERS),
    validate(eventValidation.removeUserFromEvent),
    eventController.removeUserFromEvent
  );

export default router;
