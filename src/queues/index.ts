import { Command, Redis } from "ioredis";
import { config } from "../constants/config";
import { logger } from "../utils/logger";

export const QUEUES = {
  EMAIL: "email",
  PDF: "pdf",
  TELEGRAM: "telegram",
  GOOGLE_SHEET: "google-sheet",
  STRIPE: "stripe",
  CLEANUP: "cleanup",
} as const;

export type QueueName = (typeof QUEUES)[keyof typeof QUEUES];

let connection: Redis | null = null;

export function getConnection(): Redis {
  if (!connection) {
    connection = new Redis(config.redis.url, {
      maxRetriesPerRequest: null,
      enableReadyCheck: false,
    });

    const maskedUrl = config.redis.url.replace(
      /(:[^@]+)@/,
      (_, auth) => `:${"*".repeat(auth.length - 1)}@`
    );
    logger.info(`Connecting to Redis at ${maskedUrl}`);

    connection.on("ready", () => logger.info("Connected to Redis"));
    connection.on("error", (error) =>
      logger.error("Redis connection error: %s", error.message)
    );
  }
  return connection;
}

export async function pingRedis(timeoutMs: number): Promise<boolean> {
  if (connection?.status !== "ready") return false;
  const command = new Command("ping", [], { replyEncoding: "utf8" });
  command.setTimeout(timeoutMs);
  return (await connection.sendCommand(command)) === "PONG";
}

export async function closeConnection(): Promise<void> {
  if (connection) {
    await connection.quit();
    connection = null;
    logger.info("Redis connection closed");
  }
}

export const defaultJobOptions = {
  attempts: 3,
  backoff: { type: "exponential" as const, delay: 5000 },
  removeOnComplete: { age: 86400, count: 100 },
  removeOnFail: { age: 604800 },
};
