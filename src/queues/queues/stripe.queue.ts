import { Queue } from "bullmq";
import Stripe from "stripe";
import { QUEUES } from "../index";
import { createQueue, createWorker, addJob } from "../queue.service";
import { logger } from "../../utils/logger";
import * as stripeService from "../../services/stripe.service";

let queue: Queue | null = null;

function getQueue(): Queue {
  if (!queue) {
    queue = createQueue(QUEUES.STRIPE);
  }
  return queue;
}

export function startStripeWorker(): void {
  createWorker(QUEUES.STRIPE, async (job) => {
    const { name, data } = job;

    switch (name) {
      case "handle-payment-succeeded":
        await stripeService.handlePaymentIntentSucceeded(
          data.appName,
          data.paymentIntent as Stripe.PaymentIntent
        );
        break;
      case "handle-payment-failed":
        await stripeService.handlePaymentFailed(
          data.appName,
          data.paymentIntent as Stripe.PaymentIntent
        );
        break;
      case "handle-session-expired":
        await stripeService.handleCheckoutSessionExpired(
          data.appName,
          data.checkoutSession as Stripe.Checkout.Session
        );
        break;
      default:
        logger.warn(`Unknown stripe job: ${name}`);
    }
  });
}

export async function dispatchStripeEvent(payload: {
  type: "payment-succeeded" | "payment-failed" | "session-expired";
  appName: string;
  data: unknown;
}): Promise<void> {
  const jobMap: Record<string, string> = {
    "payment-succeeded": "handle-payment-succeeded",
    "payment-failed": "handle-payment-failed",
    "session-expired": "handle-session-expired",
  };
  await addJob(getQueue(), jobMap[payload.type], {
    appName: payload.appName,
    [payload.type === "session-expired" ? "checkoutSession" : "paymentIntent"]:
      payload.data,
  });
}

export { getQueue as getStripeQueue };
