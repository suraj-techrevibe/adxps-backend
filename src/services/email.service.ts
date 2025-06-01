import path from "path";
import { readFileSync } from "fs";
import Handlebars from "handlebars";
import Mail, { Address } from "nodemailer/lib/mailer";

import { logger } from "../utils/logger";
import { config } from "../constants/config";
import { EmailTypeEnum } from "../lib/enums";
import { HydratedTaxation } from "../models";
import { transport } from "../utils/nodemailer";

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

    const whatsappMessage = `Can I get an update on my tax return — Ref: ${taxationInfo.referenceNumber}, Name: ${taxationInfo.firstName} ${taxationInfo.lastName}, TFN: ${taxationInfo.taxFileNumber}, Visa Status: ${taxationInfo.visaStatus}, Work Position: ${taxationInfo.workPosition}, Contact: ${taxationInfo.phone}, Email: ${taxationInfo.email}.`;
    const whatsappUrl = `https://wa.me/${
      config.whatsappNumbers.taxation
    }?text=${encodeURI(whatsappMessage)}`;

    const html = getEmailTemplate(EmailTypeEnum.TAXATION_CONFIRMATION_EMAIL, {
      firstName: taxationInfo.firstName,
      referenceNumber: taxationInfo.referenceNumber,
      whatsappUrl: whatsappUrl,
    });

    await sendEmail(from, to, subject, html);
  } catch (error: unknown) {
    logger.error("Failed to send taxation confirmation email");
  }
}

export { sendTaxationReportEmail, sendTaxationConfirmationEmail };
