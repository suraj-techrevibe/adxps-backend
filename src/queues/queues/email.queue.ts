import { Queue } from "bullmq";
import { QUEUES, defaultJobOptions } from "../index";
import { createQueue, createWorker, addJob } from "../queue.service";
import { sendEmail } from "../jobs/shared/sendEmail.job";
import { logger } from "../../utils/logger";

let queue: Queue | null = null;

function getQueue(): Queue {
  if (!queue) {
    queue = createQueue(QUEUES.EMAIL);
  }
  return queue;
}

export function startEmailWorker(): void {
  createWorker(QUEUES.EMAIL, async (job) => {
    const { name, data } = job;

    switch (name) {
      case "send-email":
        await sendEmail(data);
        break;
      default:
        logger.warn(`Unknown email job: ${name}`);
    }
  });
}

export async function dispatchEmail(payload: {
  from: string | { name: string; address: string };
  to: string | { name: string; address: string } | (string | { name: string; address: string })[];
  subject: string;
  html: string;
  attachments?: { filename: string; content: Buffer | string }[];
}): Promise<void> {
  await addJob(getQueue(), "send-email", payload);
}

export { getQueue as getEmailQueue };
