import { Queue } from "bullmq";
import { QUEUES } from "../index";
import { createQueue, createWorker } from "../queue.service";
import { logger } from "../../utils/logger";
import { kirtanSaanjhContentModel } from "../../models";

let queue: Queue | null = null;

function getQueue(): Queue {
  if (!queue) {
    queue = createQueue(QUEUES.CLEANUP);
  }
  return queue;
}

export function startCleanupWorker(): void {
  createWorker(QUEUES.CLEANUP, async (job) => {
    const { name } = job;

    switch (name) {
      case "purge-soft-deleted": {
        const thirtyDaysAgo = new Date(
          Date.now() - 30 * 24 * 60 * 60 * 1000
        );
        const result = await kirtanSaanjhContentModel.deleteMany({
          isDeleted: true,
          deletedAt: { $lte: thirtyDaysAgo },
        });
        logger.info(
          `Purged ${result.deletedCount} soft-deleted content records`
        );
        break;
      }

      default:
        logger.warn(`Unknown cleanup job: ${name}`);
    }
  });
}

export function getCleanupQueue(): Queue {
  return getQueue();
}
