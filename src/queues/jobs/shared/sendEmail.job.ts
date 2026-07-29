import Mail from "nodemailer/lib/mailer";
import { logger } from "../../../utils/logger";
import { transport, getTransport } from "../../../utils/nodemailer";
import { isKnownSender, resolveSender } from "../../../utils/senders";

interface SendEmailPayload {
  from: string | Mail.Address;
  to: string | Mail.Address | (string | Mail.Address)[];
  subject: string;
  html: string;
  attachments?: Mail.Attachment[];
}

export async function sendEmail(payload: SendEmailPayload): Promise<void> {
  const { from, to, subject, html, attachments } = payload;

  let mailer = transport;

  if (typeof from === "string" && isKnownSender(from)) {
    const sender = resolveSender(from);
    mailer = getTransport(sender.mailbox);
    const resolvedFrom = { name: sender.name, address: sender.email };
    logger.info(`To: ${to} | Subject: ${subject} | From: ${sender.email}`, "Sending email via queue");
    await mailer.sendMail({ from: resolvedFrom, html, subject, to, attachments });
  } else {
    logger.info(`To: ${to} | Subject: ${subject}`, "Sending email via queue");
    await transport.sendMail({ from, html, subject, to, attachments });
  }

  logger.info(`To: ${to} | Subject: ${subject}`, "Email sent via queue");
}
