import { logger } from "../utils/logger";
import {
  startEmailWorker,
  startPdfWorker,
  startTelegramWorker,
  startGoogleSheetWorker,
  startStripeWorker,
  startCleanupWorker,
} from "./queues";

let workersStarted = false;

export function startAllWorkers(): void {
  if (workersStarted) {
    logger.warn("Queue workers already started");
    return;
  }

  startEmailWorker();
  startPdfWorker();
  startTelegramWorker();
  startGoogleSheetWorker();
  startStripeWorker();
  startCleanupWorker();

  workersStarted = true;
  logger.info("All queue workers started");
}
