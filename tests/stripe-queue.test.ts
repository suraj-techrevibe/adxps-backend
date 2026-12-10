import { beforeEach, describe, expect, it, vi } from "vitest";

const { addJobMock, createQueueMock } = vi.hoisted(() => ({
  addJobMock: vi.fn().mockResolvedValue(undefined),
  createQueueMock: vi.fn().mockReturnValue({}),
}));

vi.mock("../src/queues/queue.service", () => ({
  addJob: addJobMock,
  createQueue: createQueueMock,
  createWorker: vi.fn(),
}));

import { dispatchStripeEvent } from "../src/queues/queues/stripe.queue";

describe("Stripe event queue", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("uses the Stripe event id as the BullMQ job id", async () => {
    const payload = {
      type: "payment-succeeded" as const,
      appName: "event",
      eventId: "evt_duplicate_delivery",
      data: { id: "pi_event_payment" },
    };

    await dispatchStripeEvent(payload);
    await dispatchStripeEvent(payload);

    expect(addJobMock).toHaveBeenCalledTimes(2);
    expect(addJobMock).toHaveBeenNthCalledWith(
      1,
      expect.anything(),
      "handle-payment-succeeded",
      { appName: "event", paymentIntent: payload.data },
      { jobId: "evt_duplicate_delivery" }
    );
    expect(addJobMock).toHaveBeenNthCalledWith(
      2,
      expect.anything(),
      "handle-payment-succeeded",
      { appName: "event", paymentIntent: payload.data },
      { jobId: "evt_duplicate_delivery" }
    );
  });
});
