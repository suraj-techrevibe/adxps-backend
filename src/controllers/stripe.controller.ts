import express from "express";
import httpStatus from "http-status";

import { logger } from "../utils/logger";
import { stripeService } from "../services";
import { ApiError } from "../utils/apiError";
import { catchAsync } from "../utils/catchAsync";

const handleStripeWebhook = catchAsync(
  async (req: express.Request, res: express.Response) => {
    const sig = req.headers["stripe-signature"];
    let event;

    try {
      event = await stripeService.constructWebhookEvent(req.body, sig);
    } catch (error: any) {
      logger.error(`Stripe Webhook Error: ${error.message}`);
      throw new ApiError(
        httpStatus.BAD_REQUEST,
        `Stripe Webhook Error: ${error?.message}`
      );
    }

    if (event.type === "payment_intent.succeeded") {
      const paymentIntent = event.data.object;
      await stripeService.handlePaymentIntentSucceeded(paymentIntent);
    }

    res.end();
  }
);

export { handleStripeWebhook };
