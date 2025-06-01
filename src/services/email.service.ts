import path from "path";
import { readFileSync } from "fs";
import Handlebars from "handlebars";

import { config } from "../constants/config";
import { EmailTypeEnum } from "../lib/enums";
import { HydratedTaxation } from "../models";
import { transport } from "../utils/nodemailer";
import { logger } from "../utils/logger";
import Mail, { Address } from "nodemailer/lib/mailer";

function getEmailTemplate(type: EmailTypeEnum, context: any = {}) {
  let source: string = "";

  switch (type) {
    case EmailTypeEnum.TAXATION_REPORT_EMAIL:
      source = readFileSync(
        path.join(__dirname, "../templates/taxationReport.template.html"),
        "utf-8"
      );
      break;

    case EmailTypeEnum.TAXATION_CONFIRMATION_EMAIL:
      source = readFileSync(
        path.join(__dirname, "../templates/taxationConfirmation.template.html"),
        "utf-8"
      );
      break;
  }

  const template = Handlebars.compile(source);
  return template(context, {
    allowProtoPropertiesByDefault: true,
  });
}

async function sendEmail(
  from: string | Address,
  to: string | Address,
  subject: string,
  html: string
) {
  const options: Mail.Options = { from, html, subject, to };
  await transport.sendMail(options);
}

async function sendTaxationReportEmail(taxationInfo: HydratedTaxation) {
  try {
    const from = {
      name: "AD Tax",
      address: config.emails.taxation.from,
    };
    const to = config.emails.taxation.to;
    const subject = "Tax Return Report";
    const html = getEmailTemplate(
      EmailTypeEnum.TAXATION_REPORT_EMAIL,
      taxationInfo
    );

    await sendEmail(from, to, subject, html);
  } catch (error: unknown) {
    logger.error("Failed to send taxation report email");
  }
}

async function sendTaxationConfirmationEmail(taxationInfo: HydratedTaxation) {
  try {
    const from = {
      name: "AD Tax",
      address: config.emails.taxation.from,
    };
    const to = taxationInfo.email;
    const subject = "Tax Return Confirmation";
    const html = getEmailTemplate(EmailTypeEnum.TAXATION_CONFIRMATION_EMAIL);

    await sendEmail(from, to, subject, html);
  } catch (error: unknown) {
    logger.error("Failed to send taxation confirmation email");
  }
}

export { sendTaxationReportEmail, sendTaxationConfirmationEmail };
