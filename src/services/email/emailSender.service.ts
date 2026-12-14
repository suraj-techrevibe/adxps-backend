import path from "path";
import { readFileSync } from "fs";
import Mail, { Address } from "nodemailer/lib/mailer";
import nodemailer from "nodemailer";

import { logger } from "../../utils/logger";
import Handlebars from "../../utils/handlebars";
import { EmailTypeEnum } from "../../lib/enums";
import { transport, getTransport } from "../../utils/nodemailer";
import { resolveSender, isKnownSender } from "../../utils/senders";

function getEmailTemplate(
  type: EmailTypeEnum,
  context: object = {}
) {
  let source: string = "";

  switch (type) {
    case EmailTypeEnum.TAX_FILING_REPORT_EMAIL:
      source = readFileSync(
        path.join(__dirname, "../../templates/taxFilingReport.template.html"),
        "utf-8"
      );
      break;

    case EmailTypeEnum.TAX_FILING_CONFIRMATION_EMAIL:
      source = readFileSync(
        path.join(
          __dirname,
          "../../templates/taxFilingConfirmation.template.html"
        ),
        "utf-8"
      );
      break;

    case EmailTypeEnum.TAX_EXPERT_BOOKING_REPORT_EMAIL:
      source = readFileSync(
        path.join(
          __dirname,
          "../../templates/taxExpertBookingReport.template.html"
        ),
        "utf-8"
      );
      break;

    case EmailTypeEnum.TAX_EXPERT_BOOKING_CONFIRMATION_EMAIL:
      source = readFileSync(
        path.join(
          __dirname,
          "../../templates/taxExpertBookingConfirmation.template.html"
        ),
        "utf-8"
      );
      break;

    case EmailTypeEnum.TRAVEL_FLIGHT_BOOKING_REPORT_EMAIL:
      source = readFileSync(
        path.join(
          __dirname,
          "../../templates/travelFlightBookingReport.template.html"
        ),
        "utf-8"
      );
      break;

    case EmailTypeEnum.TRAVEL_FLIGHT_BOOKING_CONFIRMATION_EMAIL:
      source = readFileSync(
        path.join(
          __dirname,
          "../../templates/travelFlightBookingConfirmation.template.html"
        ),
        "utf-8"
      );
      break;

    case EmailTypeEnum.TRAVEL_PACKAGE_BOOKING_REPORT_EMAIL:
      source = readFileSync(
        path.join(
          __dirname,
          "../../templates/travelPackageBookingReport.template.html"
        ),
        "utf-8"
      );
      break;

    case EmailTypeEnum.TRAVEL_PACKAGE_BOOKING_CONFIRMATION_EMAIL:
      source = readFileSync(
        path.join(
          __dirname,
          "../../templates/travelPackageBookingConfirmation.template.html"
        ),
        "utf-8"
      );
      break;

    case EmailTypeEnum.TRAVEL_INQUIRY_EMAIL:
      source = readFileSync(
        path.join(__dirname, "../../templates/travelInquiry.template.html"),
        "utf-8"
      );
      break;

    case EmailTypeEnum.CONSULT_APPOINTMENT_BOOKING_REPORT_EMAIL:
      source = readFileSync(
        path.join(
          __dirname,
          "../../templates/consultAppointmentBookingReport.template.html"
        ),
        "utf-8"
      );
      break;

    case EmailTypeEnum.CONSULT_APPOINTMENT_BOOKING_CONFIRMATION_EMAIL:
      source = readFileSync(
        path.join(
          __dirname,
          "../../templates/consultAppointmentBookingConfirmation.template.html"
        ),
        "utf-8"
      );
      break;

    case EmailTypeEnum.CONSULT_INSTRUCTOR_BOOKING_REPORT_EMAIL:
      source = readFileSync(
        path.join(
          __dirname,
          "../../templates/consultInstructorBookingReport.template.html"
        ),
        "utf-8"
      );
      break;

    case EmailTypeEnum.CONSULT_INQUIRY_EMAIL:
      source = readFileSync(
        path.join(__dirname, "../../templates/consultInquiry.template.html"),
        "utf-8"
      );
      break;

    case EmailTypeEnum.CONSULT_INSTRUCTOR_BOOKING_CONFIRMATION_EMAIL:
      source = readFileSync(
        path.join(
          __dirname,
          "../../templates/consultInstructorBookingConfirmation.template.html"
        ),
        "utf-8"
      );
      break;

    case EmailTypeEnum.EVENT_BOOKING_CONFIRMATION:
      source = readFileSync(
        path.join(
          __dirname,
          "../../templates/eventBookingConfirmation.template.html"
        ),
        "utf-8"
      );
      break;

    case EmailTypeEnum.EVENT_GUEST_INVITATION:
      source = readFileSync(
        path.join(
          __dirname,
          "../../templates/eventGuestInvitation.template.html"
        ),
        "utf-8"
      );
      break;

    case EmailTypeEnum.EVENT_CONTACT_MESSAGE_CONFIRMATION:
      source = readFileSync(
        path.join(
          __dirname,
          "../../templates/eventContactMessageConfirmation.template.html"
        ),
        "utf-8"
      );
      break;

    case EmailTypeEnum.ACCOUNT_VERIFICATION_EMAIL:
      source = readFileSync(
        path.join(__dirname, "../../templates/accountVerification.template.html"),
        "utf-8"
      );
      break;

    case EmailTypeEnum.ACCOUNT_VERIFIED_EMAIL:
      source = readFileSync(
        path.join(__dirname, "../../templates/accountVerified.template.html"),
        "utf-8"
      );
      break;

    case EmailTypeEnum.RESET_PASSWORD_EMAIL:
      source = readFileSync(
        path.join(__dirname, "../../templates/resetPassword.template.html"),
        "utf-8"
      );
      break;

    case EmailTypeEnum.USER_INVITATION_EMAIL:
      source = readFileSync(
        path.join(__dirname, "../../templates/userInvitation.template.html"),
        "utf-8"
      );
      break;

    case EmailTypeEnum.GENERAL_INQUIRY_EMAIL:
      source = readFileSync(
        path.join(__dirname, "../../templates/generalInquiry.template.html"),
        "utf-8"
      );
      break;

    case EmailTypeEnum.MORTGAGE_BROKER_INQUIRY_EMAIL:
      source = readFileSync(
        path.join(
          __dirname,
          "../../templates/mortgageBrokerInquiry.template.html"
        ),
        "utf-8"
      );
      break;

    case EmailTypeEnum.ORGANISER_ACCOUNT_CREATION_EMAIL:
      source = readFileSync(
        path.join(
          __dirname,
          "../../templates/organizerAccountCreation.template.html"
        ),
        "utf-8"
      );
      break;

    case EmailTypeEnum.ORGANISER_REQUEST_SUBMISSION_EMAIL:
      source = readFileSync(
        path.join(
          __dirname,
          "../../templates/organizerRequestSubmission.template.html"
        ),
        "utf-8"
      );
      break;

    case EmailTypeEnum.ORGANISER_REQUEST_REJECTION_EMAIL:
      source = readFileSync(
        path.join(
          __dirname,
          "../../templates/organizerRequestRejection.template.html"
        ),
        "utf-8"
      );
      break;

    case EmailTypeEnum.PASSWORD_CHANGE_NOTIFICATION_EMAIL:
      source = readFileSync(
        path.join(
          __dirname,
          "../../templates/passwordChangeNotification.template.html"
        ),
        "utf-8"
      );
      break;

    case EmailTypeEnum.KIRTAN_SAA_NJH_VOLUNTEER_CONFIRMATION:
      source = readFileSync(
        path.join(
          __dirname,
          "../../templates/kirtanSaanjhVolunteerConfirmation.template.html"
        ),
        "utf-8"
      );
      break;

    case EmailTypeEnum.KIRTAN_SAA_NJH_VOLUNTEER_REPORT:
      source = readFileSync(
        path.join(
          __dirname,
          "../../templates/kirtanSaanjhVolunteerReport.template.html"
        ),
        "utf-8"
      );
      break;

    case EmailTypeEnum.KIRTAN_SAA_NJH_PARTNER_CONFIRMATION:
      source = readFileSync(
        path.join(
          __dirname,
          "../../templates/kirtanSaanjhPartnerConfirmation.template.html"
        ),
        "utf-8"
      );
      break;

    case EmailTypeEnum.KIRTAN_SAA_NJH_PARTNER_REPORT:
      source = readFileSync(
        path.join(
          __dirname,
          "../../templates/kirtanSaanjhPartnerReport.template.html"
        ),
        "utf-8"
      );
      break;

    case EmailTypeEnum.KIRTAN_SAA_NJH_DONATION_RECEIPT:
      source = readFileSync(
        path.join(
          __dirname,
          "../../templates/kirtanSaanjhDonationReceipt.template.html"
        ),
        "utf-8"
      );
      break;
  }

  const template = Handlebars.compile(source);
  return template(context, {
    allowProtoPropertiesByDefault: true,
  });
}

export interface EmailOptions {
  from: string;
  to: string | Address | (string | Address)[];
  subject: string;
  html: string;
  text?: string;
  attachments?: Mail.Attachment[];
  cc?: string | Address | (string | Address)[];
  bcc?: string | Address | (string | Address)[];
  replyTo?: string | Address;
}

async function sendEmail(
  senderOrFrom: string | Address,
  to: string | Address | (string | Address)[],
  subject: string,
  html: string,
  attachments?: Mail.Attachment[],
  mailerTransport?: nodemailer.Transporter
) {
  let resolvedFrom: string | Address;
  let selectedTransport: nodemailer.Transporter;

  if (typeof senderOrFrom === "string" && isKnownSender(senderOrFrom)) {
    const sender = resolveSender(senderOrFrom);
    resolvedFrom = { name: sender.name, address: sender.email };
    selectedTransport = getTransport(sender.mailbox);
  } else {
    resolvedFrom = senderOrFrom;
    selectedTransport = mailerTransport || transport;
  }
  const options: Mail.Options = { from: resolvedFrom, html, subject, to, attachments };
  logger.info(`To: ${to} | Subject: ${subject}`, "Sending email");
  await selectedTransport.sendMail(options);
  logger.info(`To: ${to} | Subject: ${subject}`, "Email sent successfully");
}

export async function sendEmailWithSender(options: EmailOptions): Promise<void> {
  const sender = resolveSender(options.from);
  const transport = getTransport(sender.mailbox);
  const from: Address = { name: sender.name, address: sender.email };

  const mailOptions: Mail.Options = {
    from,
    to: options.to,
    subject: options.subject,
    html: options.html,
    text: options.text,
    attachments: options.attachments,
    cc: options.cc,
    bcc: options.bcc,
    replyTo: options.replyTo,
  };

  logger.info(`To: ${options.to} | Subject: ${options.subject}`, "Sending email via sendEmailWithSender");
  await transport.sendMail(mailOptions);
  logger.info(`To: ${options.to} | Subject: ${options.subject}`, "Email sent successfully via sendEmailWithSender");
}


export { getEmailTemplate, sendEmail };
