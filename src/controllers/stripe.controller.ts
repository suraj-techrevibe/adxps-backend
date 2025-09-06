import express from "express";
import httpStatus from "http-status";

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
      throw new ApiError(
        httpStatus.BAD_REQUEST,
        `Webhook Error: ${error.message}`
      );
    }

    // console.log("Event Type: ", event.type);

    // if (event.type === "checkout.session.completed") {
    //   const session = event.data.object;
    //   await stripeService.handleCheckoutSessionCompleted(session);
    // }

    if (event.type === "payment_intent.succeeded") {
      const paymentIntent = event.data.object;
      await stripeService.handlePaymentIntentSucceeded(paymentIntent);
    }

    res.end();
  }
);

export { handleStripeWebhook };
