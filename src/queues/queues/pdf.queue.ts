import { Queue } from "bullmq";
import { QUEUES } from "../index";
import { createQueue, createWorker, addJob } from "../queue.service";
import { logger } from "../../utils/logger";

let queue: Queue | null = null;

function getQueue(): Queue {
  if (!queue) {
    queue = createQueue(QUEUES.PDF);
  }
  return queue;
}

export function startPdfWorker(): void {
  createWorker(QUEUES.PDF, async (job) => {
    const { name } = job;

    switch (name) {
      default:
        logger.warn(`Unknown pdf job: ${name}`);
    }
  });
}

export async function dispatchPdfGeneration(payload: {
  template: string;
  context: Record<string, unknown>;
}): Promise<void> {
  await addJob(getQueue(), "generate-pdf", payload);
}

export { getQueue as getPdfQueue };
