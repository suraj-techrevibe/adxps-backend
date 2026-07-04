import express from "express";
import httpStatus from "http-status";

import { logger } from "../utils/logger";
import { stripeService } from "../services";
import { ApiError } from "../utils/apiError";
import { catchAsync } from "../utils/catchAsync";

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
        await stripeService.handlePaymentIntentSucceeded(appName, paymentIntent);
        break;
      }

      case "checkout.session.expired": {
        const checkoutSession = event.data.object;
        await stripeService.handleCheckoutSessionExpired(appName, checkoutSession);
        break;
      }

      case "payment_intent.payment_failed": {
        const paymentIntent = event.data.object;
        await stripeService.handlePaymentFailed(appName, paymentIntent);
        break;
      }
    }

    res.end();
  }
);

export { handleStripeWebhook };
