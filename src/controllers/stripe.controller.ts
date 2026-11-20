import express from "express";
import httpStatus from "http-status";

import { logger } from "../utils/logger";
import { stripeService } from "../services";
import { ApiError } from "../utils/apiError";
import { catchAsync } from "../utils/catchAsync";
import { StripePaymentActionEnum } from "../lib/enums";

import { dispatchStripeEvent } from "../queues/queues";

const handleStripeWebhook = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const appName = req.params.appName as string;
    const sig = req.headers["stripe-signature"];
    let event;

    try {
      event = await stripeService.constructWebhookEvent(appName, req.body, sig);
    } catch (error: any) {
      logger.error(`Stripe Webhook Error: ${error.message}`);
      throw new ApiError(
        httpStatus.BAD_REQUEST,
        `Stripe Webhook Error: ${error?.message}`
      );
    }

    switch (event.type) {
      case "payment_intent.succeeded": {
        const paymentIntent = event.data.object;
        await dispatchStripeEvent({
          type: "payment-succeeded",
          appName,
          data: paymentIntent,
        });
        break;
      }

      case "checkout.session.completed": {
        const checkoutSession = event.data.object;
        const paymentIntentId = checkoutSession.payment_intent;
        const isKirtanContribution =
          appName === "kirtan" &&
          checkoutSession.metadata?.action ===
            StripePaymentActionEnum.DONATE_KIRTAN_SAA_NJH &&
          checkoutSession.payment_status === "paid" &&
          typeof paymentIntentId === "string";

        if (isKirtanContribution) {
          const paymentIntent = await stripeService.retrievePaymentIntent(
            appName,
            paymentIntentId
          );
          await dispatchStripeEvent({
            type: "payment-succeeded",
            appName,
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
          data: checkoutSession,
        });
        break;
      }

      case "payment_intent.payment_failed": {
        const paymentIntent = event.data.object;
        await dispatchStripeEvent({
          type: "payment-failed",
          appName,
          data: paymentIntent,
        });
        break;
      }
    }

    res.end();
  }
);

export { handleStripeWebhook };
