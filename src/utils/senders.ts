import { logger } from "./logger";

export type Mailbox = "admin" | "events";

export interface SenderConfig {
  email: string;
  name: string;
  mailbox: Mailbox;
}

export const EMAIL_SENDERS: Record<string, SenderConfig> = {
  admin: {
    email: "admin@adxps.com.au",
    name: "AD Admin",
    mailbox: "admin",
  },
  consult: {
    email: "consult@adxps.com.au",
    name: "AD Consult Services",
    mailbox: "admin",
  },
  adexpress: {
    email: "adexpress@zohomail.com.au",
    name: "AD Express Services",
    mailbox: "admin",
  },
  info: {
    email: "info@adxps.com.au",
    name: "AD Express Services",
    mailbox: "admin",
  },
  noreply: {
    email: "noreply@adxps.com.au",
    name: "AD Express Team",
    mailbox: "admin",
  },
  support: {
    email: "support@adxps.com.au",
    name: "AD Support Team",
    mailbox: "admin",
  },
  tax: {
    email: "tax@adxps.com.au",
    name: "AD Tax",
    mailbox: "admin",
  },
  travel: {
    email: "travel@adxps.com.au",
    name: "AD Travels",
    mailbox: "admin",
  },
};

export const EVENTS_SENDERS: Record<string, SenderConfig> = {
  events: {
    email: "events@adxps.com.au",
    name: "AD Entertainments",
    mailbox: "events",
  },
  kirtan: {
    email: "kirtan@adxps.com.au",
    name: "Kirtan Saanjh",
    mailbox: "events",
  },
  tickets: {
    email: "tickets@adxps.com.au",
    name: "AD Events Tix",
    mailbox: "events",
  },
  volunteers: {
    email: "volunteers@adxps.com.au",
    name: "AD Volunteers Team",
    mailbox: "events",
  },
};

export const ALL_SENDERS: Record<string, SenderConfig> = {
  ...EMAIL_SENDERS,
  ...EVENTS_SENDERS,
};

export const KNOWN_SENDER_KEYS = new Set(Object.keys(ALL_SENDERS));

export function isKnownSender(key: string): boolean {
  return KNOWN_SENDER_KEYS.has(key);
}

export function resolveSender(key: string): SenderConfig {
  const sender = ALL_SENDERS[key];
  if (!sender) {
    const error = `Unknown sender key: "${key}". Allowed: ${Array.from(KNOWN_SENDER_KEYS).join(", ")}`;
    logger.error(error);
    throw new Error(error);
  }
  return sender;
}

export function validateSenderOrThrow(key: string): void {
  if (!isKnownSender(key)) {
    const error = `Invalid sender: "${key}". Must be one of: ${Array.from(KNOWN_SENDER_KEYS).join(", ")}`;
    logger.error(error);
    throw new Error(error);
  }
}
