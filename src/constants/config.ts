import { z } from "zod";
import path from "path";
import dotenv from "dotenv";

dotenv.config({ path: path.join(__dirname, "../../.env") });

export const envVarsSchema = z.object({
  MONGODB_URL: z.string(),
  NODE_ENV: z.enum(["production", "development", "test"]),
  PORT: z.coerce.number(),
  ALLOWED_ORIGIN: z.string(),
  RATE_LIMIT_INTERVAL_MINUTES: z.coerce.number(),
  RATE_LIMIT_MAX_REQUESTS: z.coerce.number(),
  JWT_AUTH_SECRET: z.string(),
  JWT_ACCESS_EXPIRATION_MINUTES: z.coerce.number(),
  JWT_REFRESH_EXPIRATION_DAYS: z.coerce.number(),
  JWT_EVENT_TICKET_SECRET: z.string(),
  OTP_VERIFY_ACCOUNT_EXPIRATION_MINUTES: z.coerce.number(),
  OTP_RESET_PASSWORD_EXPIRATION_MINUTES: z.coerce.number(),
  CLOUDINARY_CLOUD_NAME: z.string(),
  CLOUDINARY_API_KEY: z.string(),
  CLOUDINARY_API_SECRET: z.string(),
  SMTP_HOST: z.string(),
  SMTP_PORT: z.coerce.number(),
  SMTP_USERNAME: z.string(),
  SMTP_PASSWORD: z.string(),
  STRIPE_SECRET_KEY: z.string(),
  STRIPE_WEBHOOK_SECRET: z.string(),
  CLIENT_BASE_URL: z.string().url(),
  AUTH_EMAIL_FROM: z.string(),
  TAXATION_EMAIL_FROM: z.string(),
  TAXATION_EMAIL_TO: z.string(),
  INQUIRY_EMAIL_FROM: z.string(),
  INQUIRY_EMAIL_TO: z.string(),
  TRAVEL_EMAIL_FROM: z.string(),
  TRAVEL_EMAIL_TO: z.string(),
  CONSULT_EMAIL_FROM: z.string(),
  CONSULT_EMAIL_TO: z.string(),
  EVENT_EMAIL_FROM: z.string(),
  EVENT_EMAIL_TO: z.string(),
  TAXATION_GOOGLESHEET_ID: z.string(),
  TAXATION_GOOGLESHEET_TAX_FILING_PAGE: z.string(),
  TAXATION_GOOGLESHEET_EXPERT_BOOKING_PAGE: z.string(),
  TRAVEL_GOOGLESHEET_ID: z.string(),
  TRAVEL_GOOGLESHEET_FLIGHT_BOOKING_PAGE: z.string(),
  TRAVEL_GOOGLESHEET_MULTI_FLIGHT_BOOKING_PAGE: z.string(),
  TRAVEL_GOOGLESHEET_PACKAGE_BOOKING_PAGE: z.string(),
  CONSULT_GOOGLESHEET_ID: z.string(),
  CONSULT_GOOGLESHEET_APPOINTMENT_BOOKING_PAGE: z.string(),
  CONSULT_GOOGLESHEET_INSTRUCTOR_BOOKING_PAGE: z.string(),
  TAXATION_WHATSAPP_NUMBER: z.coerce.number(),
  TRAVEL_WHATSAPP_NUMBER: z.coerce.number(),
  CONSULT_WHATSAPP_NUMBER: z.coerce.number(),
  TELEGRAM_BOT_TOKEN: z.string(),
  TRAVEL_TELEGRAM_GROUP_ID: z.string(),
  CONSULT_TELEGRAM_GROUP_ID: z.string(),
});

const { data: envVars, error, success } = envVarsSchema.safeParse(process.env);

if (!success) {
  throw new Error(`Config validation error: ${String(error)}`);
}

export const config = {
  env: envVars.NODE_ENV,
  mongoose: {
    options: {},
    url: envVars.MONGODB_URL,
  },
  port: envVars.PORT,
  allowedOrigin: envVars.ALLOWED_ORIGIN,
  rateLimit: {
    intervalMinutes: envVars.RATE_LIMIT_INTERVAL_MINUTES,
    maxRequests: envVars.RATE_LIMIT_MAX_REQUESTS,
  },
  jwt: {
    accessExpirationMinutes: envVars.JWT_ACCESS_EXPIRATION_MINUTES,
    refreshExpirationDays: envVars.JWT_REFRESH_EXPIRATION_DAYS,
    secrets: {
      auth: envVars.JWT_AUTH_SECRET,
      eventTicket: envVars.JWT_EVENT_TICKET_SECRET,
    },
  },
  otp: {
    verifyAccountExpirationMinutes:
      envVars.OTP_VERIFY_ACCOUNT_EXPIRATION_MINUTES,
    resetPasswordExpirationMinutes:
      envVars.OTP_RESET_PASSWORD_EXPIRATION_MINUTES,
  },
  cloudinary: {
    cloudName: envVars.CLOUDINARY_CLOUD_NAME,
    apiKey: envVars.CLOUDINARY_API_KEY,
    apiSecret: envVars.CLOUDINARY_API_SECRET,
  },
  smtp: {
    host: envVars.SMTP_HOST,
    port: envVars.SMTP_PORT,
    auth: {
      user: envVars.SMTP_USERNAME,
      pass: envVars.SMTP_PASSWORD,
    },
  },
  stripe: {
    secretKey: envVars.STRIPE_SECRET_KEY,
    webhookSecret: envVars.STRIPE_WEBHOOK_SECRET,
  },
  clientBaseUrl: envVars.CLIENT_BASE_URL,
  emails: {
    auth: {
      from: envVars.AUTH_EMAIL_FROM,
      to: [],
    },
    taxation: {
      from: envVars.TAXATION_EMAIL_FROM,
      to: envVars.TAXATION_EMAIL_TO.split(","),
    },
    inquiry: {
      from: envVars.INQUIRY_EMAIL_FROM,
      to: envVars.INQUIRY_EMAIL_TO.split(","),
    },
    travel: {
      from: envVars.TRAVEL_EMAIL_FROM,
      to: envVars.TRAVEL_EMAIL_TO.split(","),
    },
    consult: {
      from: envVars.CONSULT_EMAIL_FROM,
      to: envVars.CONSULT_EMAIL_TO.split(","),
    },
    event: {
      from: envVars.EVENT_EMAIL_FROM,
      to: envVars.EVENT_EMAIL_TO.split(","),
    },
  },
  googleSheets: {
    taxation: {
      id: envVars.TAXATION_GOOGLESHEET_ID,
      pages: {
        taxFiling: envVars.TAXATION_GOOGLESHEET_TAX_FILING_PAGE,
        expertBooking: envVars.TAXATION_GOOGLESHEET_EXPERT_BOOKING_PAGE,
      },
    },
    travel: {
      id: envVars.TRAVEL_GOOGLESHEET_ID,
      pages: {
        flightBooking: envVars.TRAVEL_GOOGLESHEET_FLIGHT_BOOKING_PAGE,
        multiFlightBooking:
          envVars.TRAVEL_GOOGLESHEET_MULTI_FLIGHT_BOOKING_PAGE,
        packageBooking: envVars.TRAVEL_GOOGLESHEET_PACKAGE_BOOKING_PAGE,
      },
    },
    consult: {
      id: envVars.CONSULT_GOOGLESHEET_ID,
      pages: {
        appointmentBooking:
          envVars.CONSULT_GOOGLESHEET_APPOINTMENT_BOOKING_PAGE,
        instructorBooking: envVars.CONSULT_GOOGLESHEET_INSTRUCTOR_BOOKING_PAGE,
      },
    },
  },
  whatsappNumbers: {
    taxation: envVars.TAXATION_WHATSAPP_NUMBER,
    travel: envVars.TRAVEL_WHATSAPP_NUMBER,
    consult: envVars.CONSULT_WHATSAPP_NUMBER,
  },
  telegram: {
    botToken: envVars.TELEGRAM_BOT_TOKEN,
    groupIds: {
      travel: envVars.TRAVEL_TELEGRAM_GROUP_ID,
      consult: envVars.CONSULT_TELEGRAM_GROUP_ID,
    },
  },
};
