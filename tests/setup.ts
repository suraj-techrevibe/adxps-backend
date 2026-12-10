import mongoose from "mongoose";
import { MongoMemoryReplSet } from "mongodb-memory-server";
import { afterAll, beforeAll, beforeEach, vi } from "vitest";

const testEnvironment: Record<string, string> = {
  NODE_ENV: "test",
  MONGODB_URL: "mongodb://127.0.0.1:27017/adxps-test",
  PORT: "8080",
  COOKIE_DOMAIN: "localhost",
  RATE_LIMIT_INTERVAL_MINUTES: "1",
  RATE_LIMIT_MAX_REQUESTS: "1000",
  JWT_AUTH_SECRET: "test-auth-secret",
  JWT_ACCESS_EXPIRATION_MINUTES: "15",
  JWT_REFRESH_EXPIRATION_DAYS: "30",
  JWT_EVENT_TICKET_SECRET: "test-event-ticket-secret",
  OTP_VERIFY_ACCOUNT_EXPIRATION_MINUTES: "15",
  OTP_RESET_PASSWORD_EXPIRATION_MINUTES: "15",
  CLOUDINARY_CLOUD_NAME: "test-cloud",
  CLOUDINARY_API_KEY: "test-key",
  CLOUDINARY_API_SECRET: "test-secret",
  SMTP_HOST: "localhost",
  SMTP_PORT: "25",
  SMTP_USERNAME: "test",
  SMTP_PASSWORD: "test",
  STRIPE_SECRET_KEY: "sk_test_adxps",
  STRIPE_WEBHOOK_SECRET: "whsec_test_adxps",
  CLIENT_DOMAIN_CORE: "http://localhost:3000",
  CLIENT_DOMAIN_AUTH: "http://localhost:3001",
  CLIENT_DOMAIN_ACCOUNT: "http://localhost:3002",
  CLIENT_DOMAIN_ADMIN: "http://localhost:3003",
  CLIENT_DOMAIN_TAX: "http://localhost:3004",
  CLIENT_DOMAIN_TRAVEL: "http://localhost:3005",
  CLIENT_DOMAIN_CONSULT: "http://localhost:3006",
  CLIENT_DOMAIN_EVENT: "http://localhost:3007",
  AUTH_EMAIL_FROM: "test@example.com",
  TAXATION_EMAIL_FROM: "test@example.com",
  TAXATION_EMAIL_TO: "test@example.com",
  INQUIRY_EMAIL_FROM: "test@example.com",
  INQUIRY_EMAIL_TO: "test@example.com",
  TRAVEL_EMAIL_FROM: "test@example.com",
  TRAVEL_EMAIL_TO: "test@example.com",
  CONSULT_EMAIL_FROM: "test@example.com",
  CONSULT_EMAIL_TO: "test@example.com",
  EVENT_EMAIL_FROM: "test@example.com",
  EVENT_EMAIL_TO: "test@example.com",
  TAXATION_GOOGLESHEET_ID: "test",
  TAXATION_GOOGLESHEET_TAX_FILING_PAGE: "test",
  TAXATION_GOOGLESHEET_EXPERT_BOOKING_PAGE: "test",
  TAXATION_GOOGLESHEET_MORTGAGE_BROKER_PAGE: "test",
  TRAVEL_GOOGLESHEET_ID: "test",
  TRAVEL_GOOGLESHEET_FLIGHT_BOOKING_PAGE: "test",
  TRAVEL_GOOGLESHEET_MULTI_FLIGHT_BOOKING_PAGE: "test",
  TRAVEL_GOOGLESHEET_PACKAGE_BOOKING_PAGE: "test",
  CONSULT_GOOGLESHEET_ID: "test",
  CONSULT_GOOGLESHEET_APPOINTMENT_BOOKING_PAGE: "test",
  CONSULT_GOOGLESHEET_INSTRUCTOR_BOOKING_PAGE: "test",
  CONSULT_GOOGLESHEET_INQUIRY_PAGE: "test",
  TAXATION_WHATSAPP_NUMBER: "1000000000",
  TRAVEL_WHATSAPP_NUMBER: "1000000000",
  CONSULT_WHATSAPP_NUMBER: "1000000000",
  TELEGRAM_BOT_TOKEN: "test",
  TRAVEL_TELEGRAM_GROUP_ID: "test",
  CONSULT_TELEGRAM_GROUP_ID: "test",
};

for (const [key, value] of Object.entries(testEnvironment)) {
  process.env[key] = value;
}

vi.mock("../src/queues/queues", () => ({
  dispatchEmail: vi.fn().mockResolvedValue(undefined),
  dispatchDomainEmail: vi.fn().mockResolvedValue(undefined),
  dispatchAuthEmail: vi.fn().mockResolvedValue(undefined),
  dispatchPdfGeneration: vi.fn().mockResolvedValue(undefined),
  dispatchTelegramNotification: vi.fn().mockResolvedValue(undefined),
  dispatchGoogleSheetUpdate: vi.fn().mockResolvedValue(undefined),
  dispatchStripeEvent: vi.fn().mockResolvedValue(undefined),
}));

vi.mock("../src/routes/v1/queue.route", async () => {
  const express = (await import("express")).default;
  return { default: express.Router() };
});

vi.mock("../src/utils/nodemailer", () => ({
  transport: { sendMail: vi.fn().mockResolvedValue(undefined) },
  eventsTransport: { sendMail: vi.fn().mockResolvedValue(undefined) },
  getTransport: vi.fn(() => ({
    sendMail: vi.fn().mockResolvedValue(undefined),
  })),
}));

let mongo: MongoMemoryReplSet | undefined;

beforeAll(async () => {
  mongo = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  await mongoose.connect(mongo.getUri(), { dbName: "adxps-test" });
  // Model index creation is asynchronous after connect. Waiting here keeps
  // test transactions from racing collection-level index locks.
  await Promise.all(
    Object.values(mongoose.models).map((model) => model.init())
  );
});

beforeEach(async () => {
  vi.clearAllMocks();
  await Promise.all(
    Object.values(mongoose.connection.collections).map((collection) =>
      collection.deleteMany({})
    )
  );
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongo?.stop();
});
