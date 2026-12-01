import { z } from "zod";
import path from "path";
import dotenv from "dotenv";

dotenv.config({ path: path.join(__dirname, "../../.env") });

export const envVarsSchema = z.object({
  MONGODB_URL: z.string(),
  REDIS_URL: z.string().default("redis://127.0.0.1:6379"),
  NODE_ENV: z.enum(["production", "development", "test"]),
  PORT: z.coerce.number(),
  COOKIE_DOMAIN: z.string(),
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
  SMTP_SECURE: z.union([z.boolean(), z.string()]).optional(),
  SMTP_USERNAME: z.string(),
  SMTP_PASSWORD: z.string(),
  EVENTS_SMTP_HOST: z.string().optional(),
  EVENTS_SMTP_PORT: z.coerce.number().optional(),
  EVENTS_SMTP_SECURE: z.union([z.boolean(), z.string()]).optional(),
  EVENTS_SMTP_USERNAME: z.string().optional(),
  EVENTS_SMTP_PASSWORD: z.string().optional(),

  STRIPE_SECRET_KEY: z.string(),
  STRIPE_WEBHOOK_SECRET: z.string(),
  STRIPE_SECRET_KEY_EVENT: z.string().optional(),
  STRIPE_WEBHOOK_SECRET_EVENT: z.string().optional(),
  STRIPE_SECRET_KEY_TAXATION: z.string().optional(),
  STRIPE_WEBHOOK_SECRET_TAXATION: z.string().optional(),
  STRIPE_SECRET_KEY_TRAVEL: z.string().optional(),
  STRIPE_WEBHOOK_SECRET_TRAVEL: z.string().optional(),
  STRIPE_SECRET_KEY_CONSULT: z.string().optional(),
  STRIPE_WEBHOOK_SECRET_CONSULT: z.string().optional(),
  STRIPE_SECRET_KEY_KIRTAN: z.string().optional(),
  STRIPE_WEBHOOK_SECRET_KIRTAN: z.string().optional(),
  CLIENT_DOMAIN_CORE: z.string(),
  CLIENT_DOMAIN_AUTH: z.string(),
  CLIENT_DOMAIN_ACCOUNT: z.string(),
  CLIENT_DOMAIN_ADMIN: z.string(),
  CLIENT_DOMAIN_TAX: z.string(),
  CLIENT_DOMAIN_TRAVEL: z.string(),
  CLIENT_DOMAIN_CONSULT: z.string(),
  CLIENT_DOMAIN_EVENT: z.string(),
  CLIENT_DOMAIN_KIRTAN: z.string().optional(),
  SERVER_DOMAIN: z.string().optional(),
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
  KIRTAN_EMAIL_FROM: z.string().optional(),
  KIRTAN_EMAIL_TO: z.string().optional(),
  TAXATION_GOOGLESHEET_ID: z.string(),
  TAXATION_GOOGLESHEET_TAX_FILING_PAGE: z.string(),
  TAXATION_GOOGLESHEET_EXPERT_BOOKING_PAGE: z.string(),
  TAXATION_GOOGLESHEET_MORTGAGE_BROKER_PAGE: z.string(),
  TAXATION_GOOGLESHEET_LOAN_INQUIRY_PAGE: z.string().optional(),
  TRAVEL_GOOGLESHEET_ID: z.string(),
  TRAVEL_GOOGLESHEET_FLIGHT_BOOKING_PAGE: z.string(),
  TRAVEL_GOOGLESHEET_MULTI_FLIGHT_BOOKING_PAGE: z.string(),
  TRAVEL_GOOGLESHEET_PACKAGE_BOOKING_PAGE: z.string(),
  CONSULT_GOOGLESHEET_ID: z.string(),
  CONSULT_GOOGLESHEET_APPOINTMENT_BOOKING_PAGE: z.string(),
  CONSULT_GOOGLESHEET_INSTRUCTOR_BOOKING_PAGE: z.string(),
  CONSULT_GOOGLESHEET_INQUIRY_PAGE: z.string(),
  TAXATION_WHATSAPP_NUMBER: z.coerce.number(),
  TRAVEL_WHATSAPP_NUMBER: z.coerce.number(),
  CONSULT_WHATSAPP_NUMBER: z.coerce.number(),
  TELEGRAM_BOT_TOKEN: z.string(),
  TRAVEL_TELEGRAM_GROUP_ID: z.string(),
  CONSULT_TELEGRAM_GROUP_ID: z.string(),
  GROQ_API_KEY: z.string().optional(),
  GROQ_MODEL: z.string().optional(),
  GROQ_REQUEST_TIMEOUT_MS: z.coerce.number().default(8000),
  OLLAMA_BASE_URL: z.string().optional(),
  OLLAMA_CHAT_MODEL: z.string().optional(),
  OLLAMA_EMBEDDING_MODEL: z.string().optional(),
  OLLAMA_REQUEST_TIMEOUT_MS: z.coerce.number().default(15000),
  QDRANT_URL: z.string().optional(),
  QDRANT_API_KEY: z.string().optional(),
  QDRANT_COLLECTION: z.string().default("adxps-public-knowledge"),
  QDRANT_REQUEST_TIMEOUT_MS: z.coerce.number().default(5000),
  AI_MAX_RETRIEVED_DOCUMENTS: z.coerce.number().default(5),
  AI_MIN_RELEVANCE_SCORE: z.coerce.number().default(0.45),
  AI_MAX_TOKENS: z.coerce.number().default(700),
  AI_TEMPERATURE: z.coerce.number().default(0.2),
});

const { data: envVars, error, success } = envVarsSchema.safeParse(process.env);

if (!success) {
  throw new Error(`Config validation error: ${String(error)}`);
}

export const config = {
  env: envVars.NODE_ENV,
  redis: {
    url: envVars.REDIS_URL,
  },
  mongoose: {
    options: {},
    url: envVars.MONGODB_URL,
  },
  port: envVars.PORT,
  cookieDomain: envVars.COOKIE_DOMAIN,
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
    secure: envVars.SMTP_SECURE === true || envVars.SMTP_SECURE === "true" || envVars.SMTP_PORT === 465,
    auth: {
      user: envVars.SMTP_USERNAME,
      pass: envVars.SMTP_PASSWORD,
    },
  },
  eventsSmtp: {
    host: envVars.EVENTS_SMTP_HOST || envVars.SMTP_HOST,
    port: envVars.EVENTS_SMTP_PORT || envVars.SMTP_PORT,
    secure: envVars.EVENTS_SMTP_SECURE === true || envVars.EVENTS_SMTP_SECURE === "true" || (envVars.EVENTS_SMTP_PORT || envVars.SMTP_PORT) === 465,
    auth: {
      user: envVars.EVENTS_SMTP_USERNAME || envVars.SMTP_USERNAME,
      pass: envVars.EVENTS_SMTP_PASSWORD || envVars.SMTP_PASSWORD,
    },
  },

  stripe: {
    secretKey: envVars.STRIPE_SECRET_KEY,
    webhookSecret: envVars.STRIPE_WEBHOOK_SECRET,
  },
  stripePerApp: {
    event: {
      secretKey: envVars.STRIPE_SECRET_KEY_EVENT || envVars.STRIPE_SECRET_KEY,
      webhookSecret: envVars.STRIPE_WEBHOOK_SECRET_EVENT || envVars.STRIPE_WEBHOOK_SECRET,
    },
    taxation: {
      secretKey: envVars.STRIPE_SECRET_KEY_TAXATION || envVars.STRIPE_SECRET_KEY,
      webhookSecret: envVars.STRIPE_WEBHOOK_SECRET_TAXATION || envVars.STRIPE_WEBHOOK_SECRET,
    },
    travel: {
      secretKey: envVars.STRIPE_SECRET_KEY_TRAVEL || envVars.STRIPE_SECRET_KEY,
      webhookSecret: envVars.STRIPE_WEBHOOK_SECRET_TRAVEL || envVars.STRIPE_WEBHOOK_SECRET,
    },
    consult: {
      secretKey: envVars.STRIPE_SECRET_KEY_CONSULT || envVars.STRIPE_SECRET_KEY,
      webhookSecret: envVars.STRIPE_WEBHOOK_SECRET_CONSULT || envVars.STRIPE_WEBHOOK_SECRET,
    },
    kirtan: {
      secretKey: envVars.STRIPE_SECRET_KEY_KIRTAN || envVars.STRIPE_SECRET_KEY,
      webhookSecret: envVars.STRIPE_WEBHOOK_SECRET_KIRTAN || envVars.STRIPE_WEBHOOK_SECRET,
    },
  } as Record<string, { secretKey: string; webhookSecret: string }>,
  clientDomains: {
    core: envVars.CLIENT_DOMAIN_CORE,
    auth: envVars.CLIENT_DOMAIN_AUTH,
    account: envVars.CLIENT_DOMAIN_ACCOUNT,
    admin: envVars.CLIENT_DOMAIN_ADMIN,
    tax: envVars.CLIENT_DOMAIN_TAX,
    travel: envVars.CLIENT_DOMAIN_TRAVEL,
    consult: envVars.CLIENT_DOMAIN_CONSULT,
    event: envVars.CLIENT_DOMAIN_EVENT,
    kirtan: envVars.CLIENT_DOMAIN_KIRTAN || envVars.CLIENT_DOMAIN_EVENT,
  },
  serverDomain:
    envVars.SERVER_DOMAIN || `http://localhost:${envVars.PORT}`,
  ai: {
    groq: {
      apiKey: envVars.GROQ_API_KEY,
      model: envVars.GROQ_MODEL,
      timeoutMs: envVars.GROQ_REQUEST_TIMEOUT_MS,
    },
    ollama: {
      baseUrl: envVars.OLLAMA_BASE_URL,
      chatModel: envVars.OLLAMA_CHAT_MODEL,
      embeddingModel: envVars.OLLAMA_EMBEDDING_MODEL,
      timeoutMs: envVars.OLLAMA_REQUEST_TIMEOUT_MS,
    },
    qdrant: {
      url: envVars.QDRANT_URL,
      apiKey: envVars.QDRANT_API_KEY,
      collection: envVars.QDRANT_COLLECTION,
      timeoutMs: envVars.QDRANT_REQUEST_TIMEOUT_MS,
    },
    maxRetrievedDocuments: envVars.AI_MAX_RETRIEVED_DOCUMENTS,
    minRelevanceScore: envVars.AI_MIN_RELEVANCE_SCORE,
    maxTokens: envVars.AI_MAX_TOKENS,
    temperature: envVars.AI_TEMPERATURE,
  },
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
    kirtan: {
      from: envVars.KIRTAN_EMAIL_FROM || envVars.EVENT_EMAIL_FROM,
      to: (envVars.KIRTAN_EMAIL_TO || envVars.EVENT_EMAIL_TO).split(","),
    },
  },
  googleSheets: {
    taxation: {
      id: envVars.TAXATION_GOOGLESHEET_ID,
      pages: {
        taxFiling: envVars.TAXATION_GOOGLESHEET_TAX_FILING_PAGE,
        expertBooking: envVars.TAXATION_GOOGLESHEET_EXPERT_BOOKING_PAGE,
        mortgageBroker: envVars.TAXATION_GOOGLESHEET_MORTGAGE_BROKER_PAGE,
        loanInquiry: envVars.TAXATION_GOOGLESHEET_LOAN_INQUIRY_PAGE || envVars.TAXATION_GOOGLESHEET_MORTGAGE_BROKER_PAGE,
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
        inquiry: envVars.CONSULT_GOOGLESHEET_INQUIRY_PAGE,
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
