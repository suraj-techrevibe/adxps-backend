import nodemailer from "nodemailer";

import { logger } from "./logger";
import { config } from "../constants/config";
import type { Mailbox } from "./senders";

const adminTransport = nodemailer.createTransport(config.smtp);
const eventsTransport = nodemailer.createTransport(config.eventsSmtp);

export function verifyMailTransports() {
  for (const [mailbox, transporter] of [
    ["admin", adminTransport],
    ["events", eventsTransport],
  ] as const) {
    void transporter.verify()
      .then(() => logger.info("Connected to %s email server", mailbox))
      .catch(() => logger.error("Unable to connect to %s email server. Check the SMTP configuration.", mailbox));
  }
}

export function getTransport(mailbox: Mailbox): nodemailer.Transporter {
  switch (mailbox) {
    case "events":
      return eventsTransport;
    default:
      return adminTransport;
  }
}

export { adminTransport as transport, eventsTransport };
