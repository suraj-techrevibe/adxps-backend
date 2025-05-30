import path from "path";
import { readFileSync } from "fs";
import Handlebars from "handlebars";

import { config } from "../constants/config";
import { EmailTypeEnum } from "../lib/enums";
import { HydratedTaxation } from "../models";
import { transport } from "../utils/nodemailer";
import { logger } from "../utils/logger";

function getEmailTemplate(type: EmailTypeEnum, context: any) {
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

async function sendEmail(to: string, subject: string, html: string) {
  const options = { from: config.email.from, html, subject, to };
  await transport.sendMail(options);
}

async function sendTaxationReportEmail(taxationInfo: HydratedTaxation) {
  try {
    const subject = "Tax Return Report";
    const html = getEmailTemplate(
      EmailTypeEnum.TAXATION_REPORT_EMAIL,
      taxationInfo
    );
    const to = config.email.to;

    await sendEmail(to, subject, html);
  } catch (error: unknown) {
    logger.error("Failed to send taxation report email");
    return;
  }
}

export { sendTaxationReportEmail };
