import Stripe from "stripe";
import request from "supertest";
import { describe, expect, it, vi } from "vitest";

vi.mock("../src/services/stripe.service", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("../src/services/stripe.service")>();
  return {
    ...actual,
    constructWebhookEvent: vi.fn(),
    createCheckoutSession: vi.fn(),
    retrievePaymentIntent: vi.fn(),
  };
});

import app from "../src/app";
import {
  eventBookingModel,
  eventModel,
  otpModel,
  userModel,
} from "../src/models";
import { dispatchStripeEvent } from "../src/queues/queues";
import {
  EventCategoryEnum,
  EventStatusEnum,
  EventBookingPaymentStatusEnum,
  OtpEnum,
  StripePaymentActionEnum,
} from "../src/lib/enums";
import { eventService, stripeService } from "../src/services";

const validPassword = "Password123!";

async function createUser(overrides: { isEmailVerified?: boolean } = {}) {
  return userModel.create({
    name: "Test User",
    email: "test@example.com",
    phone: "+14155552671",
    password: validPassword,
    ...overrides,
  });
}

async function createPublishedEvent(
  options: { sold?: number; total?: number } = {}
) {
  const start = new Date(Date.now() + 24 * 60 * 60 * 1000);
  const end = new Date(start.getTime() + 3 * 60 * 60 * 1000);

  return eventModel.create({
    title: "Test Live Music Event",
    description:
      "A published event used to verify the ticket checkout and booking flow.",
    categories: [EventCategoryEnum.Music],
    cover: "https://example.com/event-cover.png",
    venue: {
      name: "Test Venue",
      streetAddress: "1 Test Street",
      city: "Melbourne",
      state: "Victoria",
      country: "Australia",
      postalCode: "3000",
      coordinates: null,
    },
    schedule: {
      timezone: "Australia/Melbourne",
      occurrences: [
        {
          start,
          end,
          entry: new Date(start.getTime() - 60 * 60 * 1000),
        },
      ],
    },
    isFree: false,
    currency: "AUD",
    tickets: [
      {
        variant: "General Admission",
        price: 50,
        bookingFee: 3,
        isLimited: true,
        total: options.total ?? 10,
        sold: options.sold ?? 0,
      },
    ],
    organizer: { name: "Test Organizer", email: "organizer@example.com" },
    isTransferable: true,
    status: EventStatusEnum.PUBLISHED,
  });
}

describe("authentication and OTP", () => {
  it("logs in a verified user and sets auth cookies", async () => {
    await createUser({ isEmailVerified: true });

    const response = await request(app)
      .post("/v1/auth/login")
      .send({ email: "test@example.com", password: validPassword });

    expect(response.status).toBe(200);
    expect(response.headers["set-cookie"]).toHaveLength(2);
    expect(response.body.email).toBe("test@example.com");
    expect(response.body.password).toBeUndefined();
  });

  it("rejects invalid credentials and unverified users", async () => {
    await createUser({ isEmailVerified: true });
    const wrongPassword = await request(app)
      .post("/v1/auth/login")
      .send({ email: "test@example.com", password: "WrongPassword123!" });

    expect(wrongPassword.status).toBe(400);

    await userModel.updateOne(
      { email: "test@example.com" },
      { isEmailVerified: false }
    );
    const unverified = await request(app)
      .post("/v1/auth/login")
      .send({ email: "test@example.com", password: validPassword });

    expect(unverified.status).toBe(403);
  });

  it("verifies the account with an unexpired OTP and consumes it", async () => {
    const user = await createUser();
    await otpModel.create({
      type: OtpEnum.VERIFY_ACCOUNT,
      code: "123456",
      user: user.id,
      expiredAt: new Date(Date.now() + 60_000),
    });

    const response = await request(app)
      .post("/v1/auth/verify-account")
      .send({ email: user.email, code: "123456" });

    expect(response.status).toBe(200);
    expect((await userModel.findById(user.id))?.isEmailVerified).toBe(true);
    expect(await otpModel.countDocuments({ user: user.id })).toBe(0);
  });

  it("rejects an incorrect OTP without verifying the account", async () => {
    const user = await createUser();
    await otpModel.create({
      type: OtpEnum.VERIFY_ACCOUNT,
      code: "123456",
      user: user.id,
      expiredAt: new Date(Date.now() + 60_000),
    });

    const response = await request(app)
      .post("/v1/auth/verify-account")
      .send({ email: user.email, code: "654321" });

    expect(response.status).toBe(400);
    expect((await userModel.findById(user.id))?.isEmailVerified).toBe(false);
  });

  it("rejects an expired OTP", async () => {
    const user = await createUser();
    await otpModel.create({
      type: OtpEnum.VERIFY_ACCOUNT,
      code: "123456",
      user: user.id,
      expiredAt: new Date(Date.now() - 60_000),
    });

    const response = await request(app)
      .post("/v1/auth/verify-account")
      .send({ email: user.email, code: "123456" });

    expect(response.status).toBe(401);
    expect((await userModel.findById(user.id))?.isEmailVerified).toBe(false);
  });
});

describe("event checkout and booking", () => {
  it("creates a Stripe checkout with server-calculated ticket and fee amounts", async () => {
    const event = await createPublishedEvent();
    vi.mocked(stripeService.createCheckoutSession).mockImplementation(
      async () =>
        ({
          url: "https://checkout.stripe.test/session",
        }) as Awaited<ReturnType<typeof stripeService.createCheckoutSession>>
    );

    const response = await request(app)
      .post(`/v1/events/public/${event.slug}/checkout`)
      .send({ tickets: [{ variant: "General Admission", quantity: 2 }] });

    expect(response.status).toBe(200);
    expect(response.body.url).toBe("https://checkout.stripe.test/session");

    const [appName, lineItems, metadata] = vi.mocked(
      stripeService.createCheckoutSession
    ).mock.calls[0];
    expect(appName).toBe("event");
    expect(lineItems).toHaveLength(2);
    expect(lineItems[0]).toMatchObject({
      quantity: 2,
      price_data: { currency: "aud", unit_amount: 5000 },
    });
    expect(lineItems[1]).toMatchObject({
      quantity: 1,
      price_data: { unit_amount: 660 },
    });
    expect(metadata).toMatchObject({
      eventId: event.id,
      action: StripePaymentActionEnum.BUY_EVENT_TICKET,
    });
  });

  it("rejects checkout quantities above remaining ticket inventory", async () => {
    const event = await createPublishedEvent({ total: 3, sold: 2 });

    const response = await request(app)
      .post(`/v1/events/public/${event.slug}/checkout`)
      .send({ tickets: [{ variant: "General Admission", quantity: 2 }] });

    expect(response.status).toBe(400);
    expect(stripeService.createCheckoutSession).not.toHaveBeenCalled();
  });

  it("creates paid bookings idempotently and updates ticket inventory once", async () => {
    const event = await createPublishedEvent();
    const paymentIntent: Parameters<typeof eventService.buyEventTickets>[0] = {
      id: "pi_test_booking",
      amount: 10_660,
      currency: "aud",
      payment_method_types: ["card"],
    };
    const checkoutSession: Parameters<typeof eventService.buyEventTickets>[1] =
      {
        id: "cs_test_booking",
        metadata: {
          eventId: event.id,
          action: StripePaymentActionEnum.BUY_EVENT_TICKET,
        },
        customer_details: {
          name: "Ticket Buyer",
          email: "buyer@example.com",
          phone: "+14155552671",
        },
        line_items: {
          data: [
            {
              description:
                "General Admission - ticket for Test Live Music Event",
              quantity: 2,
              price: { unit_amount: 5000 },
            },
            {
              description: "Booking Fee (10% GST Included) - processing",
              quantity: 1,
              price: { unit_amount: 660 },
            },
          ],
        },
      };

    const first = await eventService.buyEventTickets(
      paymentIntent,
      checkoutSession
    );
    const second = await eventService.buyEventTickets(
      paymentIntent,
      checkoutSession
    );
    const booking = await eventBookingModel.findOne({
      sessionId: checkoutSession.id,
    });
    const updatedEvent = await eventModel.findById(event.id);

    expect(first.eventBookingDoc.id).toBe(second.eventBookingDoc.id);
    expect(first.created).toBe(true);
    expect(second.created).toBe(false);
    expect(await eventBookingModel.countDocuments()).toBe(1);
    expect(booking?.payment.status).toBe(EventBookingPaymentStatusEnum.PAID);
    expect(booking?.tickets).toHaveLength(2);
    expect(updatedEvent?.tickets[0].sold).toBe(2);
  });
});

describe("Stripe webhook handling", () => {
  it.each([
    ["payment_intent.succeeded", "payment-succeeded"],
    ["payment_intent.payment_failed", "payment-failed"],
    ["checkout.session.expired", "session-expired"],
    ["charge.refunded", "charge-refunded"],
    ["charge.dispute.created", "dispute-updated"],
    ["charge.dispute.closed", "dispute-updated"],
  ] as const)("queues a %s event for processing", async (type, queuedType) => {
    const stripeEvent = {
      id: "evt_test",
      type,
      data: { object: { id: "pi_or_cs_test" } },
    } as Stripe.Event;
    vi.mocked(stripeService.constructWebhookEvent).mockResolvedValue(
      stripeEvent
    );

    const response = await request(app)
      .post("/v1/stripe/webhook/event")
      .set("stripe-signature", "test-signature")
      .set("Content-Type", "application/json")
      .send(Buffer.from("{}"));

    expect(response.status).toBe(200);
    expect(dispatchStripeEvent).toHaveBeenCalledWith({
      type: queuedType,
      appName: "event",
      eventId: stripeEvent.id,
      data: stripeEvent.data.object,
    });
  });

  it("queues paid checkout completion with its event id", async () => {
    const paymentIntent = {
      id: "pi_checkout_completed",
    } as Awaited<ReturnType<typeof stripeService.retrievePaymentIntent>>;
    vi.mocked(stripeService.retrievePaymentIntent).mockResolvedValue(
      paymentIntent
    );
    vi.mocked(stripeService.constructWebhookEvent).mockResolvedValue({
      id: "evt_checkout_completed",
      type: "checkout.session.completed",
      data: {
        object: {
          payment_status: "paid",
          payment_intent: paymentIntent.id,
        },
      },
    } as Stripe.Event);

    const response = await request(app)
      .post("/v1/stripe/webhook/event")
      .set("stripe-signature", "test-signature")
      .set("Content-Type", "application/json")
      .send(Buffer.from("{}"));

    expect(response.status).toBe(200);
    expect(dispatchStripeEvent).toHaveBeenCalledWith({
      type: "payment-succeeded",
      appName: "event",
      eventId: "evt_checkout_completed",
      data: paymentIntent,
    });
  });

  it("records partial refunds and applies full refunds idempotently", async () => {
    const event = await createPublishedEvent();
    const paymentIntent: Parameters<typeof eventService.buyEventTickets>[0] = {
      id: "pi_refund_booking",
      amount: 10_660,
      currency: "aud",
      payment_method_types: ["card"],
    };
    const checkoutSession: Parameters<typeof eventService.buyEventTickets>[1] =
      {
        id: "cs_refund_booking",
        metadata: {
          eventId: event.id,
          action: StripePaymentActionEnum.BUY_EVENT_TICKET,
        },
        customer_details: {
          name: "Refund Buyer",
          email: "refund@example.com",
          phone: "+14155552671",
        },
        line_items: {
          data: [
            {
              description:
                "General Admission - ticket for Test Live Music Event",
              quantity: 2,
              price: { unit_amount: 5000 },
            },
            {
              description: "Booking Fee (10% GST Included) - processing",
              quantity: 1,
              price: { unit_amount: 660 },
            },
          ],
        },
      };
    await eventService.buyEventTickets(paymentIntent, checkoutSession);

    await stripeService.handleDisputeUpdated("event", {
      id: "dp_test_dispute",
      payment_intent: paymentIntent.id,
      charge: "ch_disputed_payment",
      status: "under_review",
    } as Stripe.Dispute);
    const disputedBooking = await eventBookingModel.findOne({
      paymentIntentId: paymentIntent.id,
    });
    expect(disputedBooking?.payment.status).toBe(
      EventBookingPaymentStatusEnum.PAID
    );
    expect(disputedBooking?.payment.disputeStatus).toBe("under_review");

    await stripeService.handleChargeRefunded("event", {
      id: "ch_partial_refund",
      amount_refunded: 300,
      refunded: false,
      payment_intent: paymentIntent.id,
    } as Stripe.Charge);
    const beforeFullRefund = await eventBookingModel.findOne({
      paymentIntentId: paymentIntent.id,
    });
    expect(beforeFullRefund?.payment.status).toBe(
      EventBookingPaymentStatusEnum.PAID
    );
    expect(beforeFullRefund?.payment.refundedAmount).toBe(3);

    const refundCharge = {
      id: "ch_full_refund",
      amount_refunded: 10_660,
      refunded: true,
      payment_intent: paymentIntent.id,
    } as Stripe.Charge;
    await stripeService.handleChargeRefunded("event", refundCharge);
    await stripeService.handleChargeRefunded("event", refundCharge);

    const refundedBooking = await eventBookingModel.findOne({
      paymentIntentId: paymentIntent.id,
    });
    expect(refundedBooking?.payment.status).toBe(
      EventBookingPaymentStatusEnum.REFUNDED
    );
    expect(refundedBooking?.payment.refundedAmount).toBe(106.6);
    expect(refundedBooking?.tickets.map((ticket) => ticket.status)).toEqual([
      "REFUNDED",
      "REFUNDED",
    ]);

    await stripeService.handleDisputeUpdated("event", {
      id: "dp_test_dispute",
      payment_intent: paymentIntent.id,
      charge: "ch_disputed_payment",
      status: "lost",
    } as Stripe.Dispute);
    const lostDisputeBooking = await eventBookingModel.findOne({
      paymentIntentId: paymentIntent.id,
    });
    expect(lostDisputeBooking?.payment.status).toBe(
      EventBookingPaymentStatusEnum.REFUNDED
    );
    expect(lostDisputeBooking?.payment.disputeStatus).toBe("lost");
  });

  it("rejects webhook requests with an invalid Stripe signature", async () => {
    vi.mocked(stripeService.constructWebhookEvent).mockRejectedValue(
      new Error("Invalid signature")
    );

    const response = await request(app)
      .post("/v1/stripe/webhook/event")
      .set("stripe-signature", "invalid")
      .set("Content-Type", "application/json")
      .send(Buffer.from("{}"));

    expect(response.status).toBe(400);
  });
});
