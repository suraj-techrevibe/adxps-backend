import Stripe from "stripe";

import { config } from "../constants/config";

const stripe = new Stripe(config.stripe.secretKey);

async function createCheckoutSession(
  lineItems: Array<Stripe.Checkout.SessionCreateParams.LineItem>,
  metadata: Stripe.Metadata,
  successUrl: string,
  cancelUrl: string
) {
  return await stripe.checkout.sessions.create({
    line_items: lineItems,
    metadata,
    mode: "payment",
    payment_method_types: ["card"],
    success_url: successUrl,
    cancel_url: cancelUrl,
    // billing_address_collection: "required",
    // automatic_tax: { enabled: true },
  });
}

export { createCheckoutSession };
