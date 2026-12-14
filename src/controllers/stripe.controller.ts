import express from "express";
import httpStatus from "http-status";

import { logger } from "../utils/logger";
import { stripeService } from "../services";
import { ApiError } from "../utils/apiError";
import { catchAsync } from "../utils/catchAsync";
import { dispatchStripeEvent } from "../queues/queues";

const handleStripeWebhook = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const appName = req.params.appName as string;
    const sig = req.headers["stripe-signature"];
    let event;

    try {
      event = await stripeService.constructWebhookEvent(appName, req.body, sig);
    } catch (error: unknown) {
      const errorMessage =
        error instanceof Error ? error.message : String(error);
      logger.error(`Stripe Webhook Error: ${errorMessage}`);
      throw new ApiError(
        httpStatus.BAD_REQUEST,
        `Stripe Webhook Error: ${errorMessage}`
      );
    }

    switch (event.type) {
      case "payment_intent.succeeded": {
        const paymentIntent = event.data.object;
        await dispatchStripeEvent({
          type: "payment-succeeded",
          appName,
          eventId: event.id,
          data: paymentIntent,
        });
        break;
      }

      case "checkout.session.completed": {
        const checkoutSession = event.data.object;
        const paymentIntentId = checkoutSession.payment_intent;
        if (
          checkoutSession.payment_status === "paid" &&
          paymentIntentId !== null &&
          (typeof paymentIntentId === "string" ||
            typeof paymentIntentId === "object")
        ) {
          const paymentIntent = await stripeService.retrievePaymentIntent(
            appName,
            paymentIntentId
          );
          await dispatchStripeEvent({
            type: "payment-succeeded",
            appName,
            eventId: event.id,
            data: paymentIntent,
          });
        }
        break;
      }

      case "checkout.session.expired": {
        const checkoutSession = event.data.object;
        await dispatchStripeEvent({
          type: "session-expired",
          appName,
          eventId: event.id,
          data: checkoutSession,
        });
        break;
      }

      case "payment_intent.payment_failed": {
        const paymentIntent = event.data.object;
        await dispatchStripeEvent({
          type: "payment-failed",
          appName,
          eventId: event.id,
          data: paymentIntent,
        });
        break;
      }

      case "charge.refunded": {
        const charge = event.data.object;
        await dispatchStripeEvent({
          type: "charge-refunded",
          appName,
          eventId: event.id,
          data: charge,
        });
        break;
      }

      case "charge.dispute.created":
      case "charge.dispute.updated":
      case "charge.dispute.closed":
      case "charge.dispute.funds_withdrawn":
      case "charge.dispute.funds_reinstated": {
        const dispute = event.data.object;
        await dispatchStripeEvent({
          type: "dispute-updated",
          appName,
          eventId: event.id,
          data: dispute,
        });
        break;
      }
    }

    res.end();
  }
);

export { handleStripeWebhook };
