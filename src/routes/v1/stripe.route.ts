import express from "express";

import { stripeController } from "../../controllers";

const router = express.Router();

router
  .route("/webhook")
  .post(
    express.raw({ type: "application/json" }),
    stripeController.handleStripeWebhook
  );

export default router;
