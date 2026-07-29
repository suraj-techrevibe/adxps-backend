import nodemailer from "nodemailer";

import { logger } from "./logger";
import { config } from "../constants/config";
import type { Mailbox } from "./senders";

const adminTransport = nodemailer.createTransport(config.smtp);

adminTransport
  .verify()
  .then(() => logger.info("Connected to admin email server (admin@adxps.com.au)"))
  .catch(() =>
    logger.error(
      "Unable to connect to admin email server. Make sure you have configured the SMTP options in .env"
    )
  );

const eventsTransport = nodemailer.createTransport(config.eventsSmtp);

eventsTransport
  .verify()
  .then(() => logger.info("Connected to events email server (events@adxps.com.au)"))
  .catch(() =>
    logger.error(
      "Unable to connect to events email server. Make sure you have configured the EVENTS_SMTP options in .env"
    )
  );

export function getTransport(mailbox: Mailbox): nodemailer.Transporter {
  switch (mailbox) {
    case "events":
      return eventsTransport;
    default:
      return adminTransport;
  }
}

export { adminTransport as transport, eventsTransport };
