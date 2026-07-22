import Mail from "nodemailer/lib/mailer";
import { logger } from "../../../utils/logger";
import { transport } from "../../../utils/nodemailer";

interface SendEmailPayload {
  from: string | Mail.Address;
  to: string | Mail.Address | (string | Mail.Address)[];
  subject: string;
  html: string;
  attachments?: Mail.Attachment[];
}

export async function sendEmail(payload: SendEmailPayload): Promise<void> {
  const { from, to, subject, html, attachments } = payload;
  logger.info(`To: ${to} | Subject: ${subject}`, "Sending email via queue");
  await transport.sendMail({ from, html, subject, to, attachments });
  logger.info(`To: ${to} | Subject: ${subject}`, "Email sent via queue");
}
