import { Queue } from "bullmq";
import { QUEUES } from "../index";
import { createQueue, createWorker, addJob } from "../queue.service";
import { notifyTravelTelegram } from "../jobs/travel/notifyTelegram.job";
import { notifyConsultTelegram } from "../jobs/consult/notifyTelegram.job";
import { logger } from "../../utils/logger";

let queue: Queue | null = null;

function getQueue(): Queue {
  if (!queue) {
    queue = createQueue(QUEUES.TELEGRAM);
  }
  return queue;
}

export function startTelegramWorker(): void {
  createWorker(QUEUES.TELEGRAM, async (job) => {
    const { name, data } = job;

    switch (name) {
      case "notify-travel":
        await notifyTravelTelegram(data);
        break;
      case "notify-consult":
        await notifyConsultTelegram(data);
        break;
      default:
        logger.warn(`Unknown telegram job: ${name}`);
    }
  });
}

export async function dispatchTelegramNotification(payload: {
  type: "travel" | "consult";
  subType: "flight-booking" | "package-booking" | "appointment-booking" | "instructor-booking" | "inquiry";
  data: unknown;
}): Promise<void> {
  const jobName =
    payload.type === "travel" ? "notify-travel" : "notify-consult";
  await addJob(getQueue(), jobName, {
    type: payload.subType,
    data: payload.data,
  });
}

export { getQueue as getTelegramQueue };
