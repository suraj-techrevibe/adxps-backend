import { Queue, Worker, JobsOptions } from "bullmq";
import { getConnection, QueueName, defaultJobOptions } from "./index";
import { logger } from "../utils/logger";

let connectionErrorShown = false;
const workers: Worker[] = [];

export function createQueue(name: QueueName): Queue {
  const queue = new Queue(name, {
    connection: getConnection(),
    defaultJobOptions,
  });

  queue.on("error", () => {
    if (!connectionErrorShown) {
      connectionErrorShown = true;
      logger.warn(
        `Queue ${name} — Redis unavailable. Queue jobs will be deferred until Redis is reachable.`
      );
    }
  });

  return queue;
}

export function createWorker(
  name: QueueName,
  handler: (job: any) => Promise<void>,
  concurrency = 5
): Worker {
  const worker = new Worker(name, handler, {
    connection: getConnection(),
    concurrency,
    limiter: {
      max: 10,
      duration: 1000,
    },
  });

  worker.on("completed", (job) => {
    logger.info(`Job ${job.id} in queue ${name} completed`);
  });

  worker.on("failed", (job, err) => {
    logger.error(`Job ${job?.id} in queue ${name} failed:`, err);
  });

  worker.on("error", () => {
    if (!connectionErrorShown) {
      connectionErrorShown = true;
      logger.warn(
        `Worker for queue ${name} — Redis unavailable. Jobs will process when Redis is reachable.`
      );
    }
  });

  workers.push(worker);
  return worker;
}

export async function closeWorkers() {
  await Promise.all(workers.map((worker) => worker.close()));
}

export async function addJob<T>(
  queue: Queue,
  jobName: string,
  data: T,
  options?: JobsOptions
) {
  return queue.add(jobName, data, options);
}
