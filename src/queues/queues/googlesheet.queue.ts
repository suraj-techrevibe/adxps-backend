import { Queue } from "bullmq";
import { QUEUES } from "../index";
import { createQueue, createWorker, addJob } from "../queue.service";
import { updateTaxationSheet } from "../jobs/taxation/updateSheet.job";
import { logger } from "../../utils/logger";

let queue: Queue | null = null;

function getQueue(): Queue {
  if (!queue) {
    queue = createQueue(QUEUES.GOOGLE_SHEET);
  }
  return queue;
}

export function startGoogleSheetWorker(): void {
  createWorker(QUEUES.GOOGLE_SHEET, async (job) => {
    const { name, data } = job;

    switch (name) {
      case "update-taxation-sheet":
        await updateTaxationSheet(data);
        break;
      default:
        logger.warn(`Unknown google-sheet job: ${name}`);
    }
  });
}

export async function dispatchGoogleSheetUpdate(payload: {
  sheet: "taxation";
  data: unknown;
}): Promise<void> {
  const jobName = `update-${payload.sheet}-sheet`;
  await addJob(getQueue(), jobName, payload.data);
}

export { getQueue as getGoogleSheetQueue };
