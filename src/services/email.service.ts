import path from "path";
import { readFileSync } from "fs";
import { formatInTimeZone } from "date-fns-tz";
import Mail, { Address } from "nodemailer/lib/mailer";
import nodemailer from "nodemailer";

import {
  HydratedConsultAppointmentBooking,
  HydratedConsultInstructorBooking,
  HydratedEvent,
  HydratedEventBooking,
  HydratedTaxExpertBooking,
  HydratedTaxFiling,
  HydratedTravelFlightBooking,
  HydratedTravelPackageBooking,
  HydratedKirtanSaanjhVolunteer,
  HydratedKirtanSaanjhPartner,
  HydratedKirtanSaanjhDonation,
} from "../models";
import { logger } from "../utils/logger";
import * as qrService from "./qr.service";
import Handlebars from "../utils/handlebars";
import { config } from "../constants/config";
import { EmailTypeEnum } from "../lib/enums";
import { transport, getTransport } from "../utils/nodemailer";
import { resolveSender, isKnownSender } from "../utils/senders";
import { inquiryValidation } from "../validations";
import { getTzAbbreviation } from "../helpers/getTzAbbreviation";
import { getCurrencySymbol } from "../helpers/getCurrencySymbol";
import { generateToken } from "./token.service";
import { TokenEnum } from "../lib/enums";

function getEmailTemplate(type: EmailTypeEnum, context: any = {}) {
  let source: string = "";

  switch (type) {
    case EmailTypeEnum.TAX_FILING_REPORT_EMAIL:
      source = readFileSync(
        path.join(__dirname, "../templates/taxFilingReport.template.html"),
        "utf-8"
      );
      break;

    case EmailTypeEnum.TAX_FILING_CONFIRMATION_EMAIL:
      source = readFileSync(
        path.join(
          __dirname,
          "../templates/taxFilingConfirmation.template.html"
        ),
        "utf-8"
      );
      break;

    case EmailTypeEnum.TAX_EXPERT_BOOKING_REPORT_EMAIL:
      source = readFileSync(
        path.join(
          __dirname,
          "../templates/taxExpertBookingReport.template.html"
        ),
        "utf-8"
      );
      break;

    case EmailTypeEnum.TAX_EXPERT_BOOKING_CONFIRMATION_EMAIL:
      source = readFileSync(
        path.join(
          __dirname,
          "../templates/taxExpertBookingConfirmation.template.html"
        ),
        "utf-8"
      );
      break;

    case EmailTypeEnum.TRAVEL_FLIGHT_BOOKING_REPORT_EMAIL:
      source = readFileSync(
        path.join(
          __dirname,
          "../templates/travelFlightBookingReport.template.html"
        ),
        "utf-8"
      );
      break;

    case EmailTypeEnum.TRAVEL_FLIGHT_BOOKING_CONFIRMATION_EMAIL:
      source = readFileSync(
        path.join(
          __dirname,
          "../templates/travelFlightBookingConfirmation.template.html"
        ),
        "utf-8"
      );
      break;

    case EmailTypeEnum.TRAVEL_PACKAGE_BOOKING_REPORT_EMAIL:
      source = readFileSync(
        path.join(
          __dirname,
          "../templates/travelPackageBookingReport.template.html"
        ),
        "utf-8"
      );
      break;

    case EmailTypeEnum.TRAVEL_PACKAGE_BOOKING_CONFIRMATION_EMAIL:
      source = readFileSync(
        path.join(
          __dirname,
          "../templates/travelPackageBookingConfirmation.template.html"
        ),
        "utf-8"
      );
      break;

    case EmailTypeEnum.TRAVEL_INQUIRY_EMAIL:
      source = readFileSync(
        path.join(__dirname, "../templates/travelInquiry.template.html"),
        "utf-8"
      );
      break;

    case EmailTypeEnum.CONSULT_APPOINTMENT_BOOKING_REPORT_EMAIL:
      source = readFileSync(
        path.join(
          __dirname,
          "../templates/consultAppointmentBookingReport.template.html"
        ),
        "utf-8"
      );
      break;

    case EmailTypeEnum.CONSULT_APPOINTMENT_BOOKING_CONFIRMATION_EMAIL:
      source = readFileSync(
        path.join(
          __dirname,
          "../templates/consultAppointmentBookingConfirmation.template.html"
        ),
        "utf-8"
      );
      break;

    case EmailTypeEnum.CONSULT_INSTRUCTOR_BOOKING_REPORT_EMAIL:
      source = readFileSync(
        path.join(
          __dirname,
          "../templates/consultInstructorBookingReport.template.html"
        ),
        "utf-8"
      );
      break;

    case EmailTypeEnum.CONSULT_INQUIRY_EMAIL:
      source = readFileSync(
        path.join(__dirname, "../templates/consultInquiry.template.html"),
        "utf-8"
      );
      break;

    case EmailTypeEnum.CONSULT_INSTRUCTOR_BOOKING_CONFIRMATION_EMAIL:
      source = readFileSync(
        path.join(
          __dirname,
          "../templates/consultInstructorBookingConfirmation.template.html"
        ),
        "utf-8"
      );
      break;

    case EmailTypeEnum.EVENT_BOOKING_CONFIRMATION:
      source = readFileSync(
        path.join(
          __dirname,
          "../templates/eventBookingConfirmation.template.html"
        ),
        "utf-8"
      );
      break;

    case EmailTypeEnum.EVENT_GUEST_INVITATION:
      source = readFileSync(
        path.join(
          __dirname,
          "../templates/eventGuestInvitation.template.html"
        ),
        "utf-8"
      );
      break;

    case EmailTypeEnum.EVENT_CONTACT_MESSAGE_CONFIRMATION:
      source = readFileSync(
        path.join(
          __dirname,
          "../templates/eventContactMessageConfirmation.template.html"
        ),
        "utf-8"
      );
      break;

    case EmailTypeEnum.ACCOUNT_VERIFICATION_EMAIL:
      source = readFileSync(
        path.join(__dirname, "../templates/accountVerification.template.html"),
        "utf-8"
      );
      break;

    case EmailTypeEnum.ACCOUNT_VERIFIED_EMAIL:
      source = readFileSync(
        path.join(__dirname, "../templates/accountVerified.template.html"),
        "utf-8"
      );
      break;

    case EmailTypeEnum.RESET_PASSWORD_EMAIL:
      source = readFileSync(
        path.join(__dirname, "../templates/resetPassword.template.html"),
        "utf-8"
      );
      break;

    case EmailTypeEnum.GENERAL_INQUIRY_EMAIL:
      source = readFileSync(
        path.join(__dirname, "../templates/generalInquiry.template.html"),
        "utf-8"
      );
      break;

    case EmailTypeEnum.MORTGAGE_BROKER_INQUIRY_EMAIL:
      source = readFileSync(
        path.join(
          __dirname,
          "../templates/mortgageBrokerInquiry.template.html"
        ),
        "utf-8"
      );
      break;

    case EmailTypeEnum.AGENT_ACCOUNT_CREATION_EMAIL:
      source = readFileSync(
        path.join(
          __dirname,
          "../templates/agentAccountCreation.template.html"
        ),
        "utf-8"
      );
      break;

    case EmailTypeEnum.AGENT_INVITATION_EMAIL:
      source = readFileSync(
        path.join(__dirname, "../templates/agentInvitation.template.html"),
        "utf-8"
      );
      break;

    case EmailTypeEnum.AGENT_REFERRAL_INVITATION_EMAIL:
      source = readFileSync(
        path.join(__dirname, "../templates/agentReferralInvitation.template.html"),
        "utf-8"
      );
      break;

    case EmailTypeEnum.ORGANISER_ACCOUNT_CREATION_EMAIL:
      source = readFileSync(
        path.join(
          __dirname,
          "../templates/organizerAccountCreation.template.html"
        ),
        "utf-8"
      );
      break;

    case EmailTypeEnum.ORGANISER_REQUEST_SUBMISSION_EMAIL:
      source = readFileSync(
        path.join(
          __dirname,
          "../templates/organizerRequestSubmission.template.html"
        ),
        "utf-8"
      );
      break;

    case EmailTypeEnum.ORGANISER_REQUEST_REJECTION_EMAIL:
      source = readFileSync(
        path.join(
          __dirname,
          "../templates/organizerRequestRejection.template.html"
        ),
        "utf-8"
      );
      break;

    case EmailTypeEnum.PASSWORD_CHANGE_NOTIFICATION_EMAIL:
      source = readFileSync(
        path.join(
          __dirname,
          "../templates/passwordChangeNotification.template.html"
        ),
        "utf-8"
      );
      break;

    case EmailTypeEnum.KIRTAN_SAA_NJH_VOLUNTEER_CONFIRMATION:
      source = readFileSync(
        path.join(
          __dirname,
          "../templates/kirtanSaanjhVolunteerConfirmation.template.html"
        ),
        "utf-8"
      );
      break;

    case EmailTypeEnum.KIRTAN_SAA_NJH_VOLUNTEER_REPORT:
      source = readFileSync(
        path.join(
          __dirname,
          "../templates/kirtanSaanjhVolunteerReport.template.html"
        ),
        "utf-8"
      );
      break;

    case EmailTypeEnum.KIRTAN_SAA_NJH_PARTNER_CONFIRMATION:
      source = readFileSync(
        path.join(
          __dirname,
          "../templates/kirtanSaanjhPartnerConfirmation.template.html"
        ),
        "utf-8"
      );
      break;

    case EmailTypeEnum.KIRTAN_SAA_NJH_PARTNER_REPORT:
      source = readFileSync(
        path.join(
          __dirname,
          "../templates/kirtanSaanjhPartnerReport.template.html"
        ),
        "utf-8"
      );
      break;

    case EmailTypeEnum.KIRTAN_SAA_NJH_DONATION_RECEIPT:
      source = readFileSync(
        path.join(
          __dirname,
          "../templates/kirtanSaanjhDonationReceipt.template.html"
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

async function sendTaxFilingReportEmail(taxFilingInfo: HydratedTaxFiling) {
  try {
    const to = config.emails.taxation.to;
    const subject = `Tax Filing Report – ${taxFilingInfo.firstName} ${taxFilingInfo.lastName} - Ref #${taxFilingInfo.referenceNumber}`;
    const html = getEmailTemplate(
      EmailTypeEnum.TAX_FILING_REPORT_EMAIL,
      taxFilingInfo
    );

    await sendEmail("admin", to, subject, html);
  } catch (error: unknown) {
    logger.error(error);
  }
}

async function sendTaxFilingConfirmationEmail(
  taxFilingInfo: HydratedTaxFiling
) {
  try {
    const to = taxFilingInfo.email;
    const subject = `✅ Tax Filing Form Received – Ref #${taxFilingInfo.referenceNumber}`;

    const whatsappMessage = `Can I get an update on my tax return — Ref: ${taxFilingInfo.referenceNumber}, Name: ${taxFilingInfo.firstName} ${taxFilingInfo.lastName}, TFN: ${taxFilingInfo.taxFileNumber}, Contact: ${taxFilingInfo.phone}, Email: ${taxFilingInfo.email}.`;
    const whatsappUrl = `https://wa.me/${config.whatsappNumbers.taxation
      }?text=${encodeURI(whatsappMessage)}`;

    const html = getEmailTemplate(EmailTypeEnum.TAX_FILING_CONFIRMATION_EMAIL, {
      firstName: taxFilingInfo.firstName,
      referenceNumber: taxFilingInfo.referenceNumber,
      whatsappUrl: whatsappUrl,
    });

    await sendEmail("tax", to, subject, html);
  } catch (error: unknown) {
    logger.error(error);
  }
}

async function sendTaxExpertBookingReportEmail(
  taxExpertBookingInfo: HydratedTaxExpertBooking
) {
  try {
    const to = config.emails.taxation.to;
    const subject = `Tax Expert Booking Report – ${taxExpertBookingInfo.firstName} ${taxExpertBookingInfo.lastName} - Ref #${taxExpertBookingInfo.referenceNumber}`;
    const html = getEmailTemplate(
      EmailTypeEnum.TAX_EXPERT_BOOKING_REPORT_EMAIL,
      taxExpertBookingInfo
    );

    await sendEmail("admin", to, subject, html);
  } catch (error: unknown) {
    logger.error(error);
  }
}

async function sendTaxExpertBookingConfirmationEmail(
  taxExpertBookingInfo: HydratedTaxExpertBooking
) {
  try {
    const to = taxExpertBookingInfo.email;
    const subject = "📞 Your Call Back Request is Confirmed – AD Tax";

    const whatsappMessage = `I recently submitted a call back form and wanted to get an update on it. — Ref: ${taxExpertBookingInfo.referenceNumber}, Name: ${taxExpertBookingInfo.firstName} ${taxExpertBookingInfo.lastName},  Contact: ${taxExpertBookingInfo.phone}, Email: ${taxExpertBookingInfo.email}.`;
    const whatsappUrl = `https://wa.me/${config.whatsappNumbers.taxation
      }?text=${encodeURI(whatsappMessage)}`;

    const html = getEmailTemplate(
      EmailTypeEnum.TAX_EXPERT_BOOKING_CONFIRMATION_EMAIL,
      {
        firstName: taxExpertBookingInfo.firstName,
        referenceNumber: taxExpertBookingInfo.referenceNumber,
        whatsappUrl: whatsappUrl,
      }
    );

    await sendEmail("tax", to, subject, html);
  } catch (error: unknown) {
    logger.error(error);
  }
}

async function sendGeneralInquiryEmail(
  inquiryInfo: inquiryValidation.DispatchGeneralInquiryRequest["body"]
) {
  try {
    const to = config.emails.inquiry.to;
    const subject = `Inquiry Summary - ${inquiryInfo.firstName} ${inquiryInfo.lastName}`;
    const html = getEmailTemplate(
      EmailTypeEnum.GENERAL_INQUIRY_EMAIL,
      inquiryInfo
    );

    await sendEmail("admin", to, subject, html);
  } catch (error: unknown) {
    logger.error(error);
  }
}

async function sendTravelFlightBookingReportEmail(
  travelFlightBookingInfo: HydratedTravelFlightBooking
) {
  try {
    const to = config.emails.travel.to;
    const subject = `Travel Flight Booking Report - ${travelFlightBookingInfo.firstName} ${travelFlightBookingInfo.lastName} – Ref #${travelFlightBookingInfo.referenceNumber}`;
    const html = getEmailTemplate(
      EmailTypeEnum.TRAVEL_FLIGHT_BOOKING_REPORT_EMAIL,
      travelFlightBookingInfo
    );

    await sendEmail("admin", to, subject, html);
  } catch (error: unknown) {
    logger.error(error);
  }
}

async function sendTravelFlightBookingConfirmationEmail(
  travelFlightBookingInfo: HydratedTravelFlightBooking
) {
  try {
    const to = travelFlightBookingInfo.email;
    const subject = `✅ Flight Booking Request Received – Ref #${travelFlightBookingInfo.referenceNumber}`;

    const whatsappMessage = `I recently submitted a flight booking form and wanted to get an update on it. — Ref: ${travelFlightBookingInfo.referenceNumber}, Name: ${travelFlightBookingInfo.firstName} ${travelFlightBookingInfo.lastName},  Contact: ${travelFlightBookingInfo.phone}, Email: ${travelFlightBookingInfo.email}.`;
    const whatsappUrl = `https://wa.me/${config.whatsappNumbers.travel
      }?text=${encodeURI(whatsappMessage)}`;

    const html = getEmailTemplate(
      EmailTypeEnum.TRAVEL_FLIGHT_BOOKING_CONFIRMATION_EMAIL,
      {
        firstName: travelFlightBookingInfo.firstName,
        referenceNumber: travelFlightBookingInfo.referenceNumber,
        whatsappUrl: whatsappUrl,
      }
    );

    await sendEmail("travel", to, subject, html);
  } catch (error: unknown) {
    logger.error(error);
  }
}

async function sendTravelPackageBookingReportEmail(
  travelPackageBookingInfo: HydratedTravelPackageBooking
) {
  try {
    const to = config.emails.travel.to;
    const subject = `Travel Package Booking Report - ${travelPackageBookingInfo.firstName} ${travelPackageBookingInfo.lastName} - Ref #${travelPackageBookingInfo.referenceNumber}`;
    const html = getEmailTemplate(
      EmailTypeEnum.TRAVEL_PACKAGE_BOOKING_REPORT_EMAIL,
      travelPackageBookingInfo
    );

    await sendEmail("admin", to, subject, html);
  } catch (error: unknown) {
    logger.error(error);
  }
}

async function sendTravelPackageBookingConfirmationEmail(
  travelPackageBookingInfo: HydratedTravelPackageBooking
) {
  try {
    const to = travelPackageBookingInfo.email;
    const subject = `✅ Travel Package Request Received – Ref #${travelPackageBookingInfo.referenceNumber}`;

    const whatsappMessage = `I recently submitted a package booking form and wanted to get an update on it. — Ref: ${travelPackageBookingInfo.referenceNumber}, Name: ${travelPackageBookingInfo.firstName} ${travelPackageBookingInfo.lastName},  Contact: ${travelPackageBookingInfo.phone}, Email: ${travelPackageBookingInfo.email}.`;
    const whatsappUrl = `https://wa.me/${config.whatsappNumbers.travel
      }?text=${encodeURI(whatsappMessage)}`;

    const html = getEmailTemplate(
      EmailTypeEnum.TRAVEL_PACKAGE_BOOKING_CONFIRMATION_EMAIL,
      {
        firstName: travelPackageBookingInfo.firstName,
        referenceNumber: travelPackageBookingInfo.referenceNumber,
        whatsappUrl: whatsappUrl,
      }
    );

    await sendEmail("travel", to, subject, html);
  } catch (error: unknown) {
    logger.error(error);
  }
}

async function sendConsultAppointmentBookingReportEmail(
  consultAppointmentBookingInfo: HydratedConsultAppointmentBooking
) {
  try {
    const to = config.emails.consult.to;
    const subject = `Consult Appointment Booking Summary - ${consultAppointmentBookingInfo.firstName} ${consultAppointmentBookingInfo.lastName}`;
    const html = getEmailTemplate(
      EmailTypeEnum.CONSULT_APPOINTMENT_BOOKING_REPORT_EMAIL,
      consultAppointmentBookingInfo
    );

    await sendEmail("admin", to, subject, html);
  } catch (error: unknown) {
    logger.error(error);
  }
}

async function sendConsultAppointmentBookingConfirmationEmail(
  consultAppointmentBookingInfo: HydratedConsultAppointmentBooking
) {
  try {
    const to = consultAppointmentBookingInfo.email;
    const subject = `✅ Consult Appointment Request Received – Ref #${consultAppointmentBookingInfo.referenceNumber}`;

    const whatsappMessage = `I recently submitted an appointment booking form and wanted to get an update on it. — Ref: ${consultAppointmentBookingInfo.referenceNumber}, Name: ${consultAppointmentBookingInfo.firstName} ${consultAppointmentBookingInfo.lastName},  Contact: ${consultAppointmentBookingInfo.phone}, Email: ${consultAppointmentBookingInfo.email}.`;
    const whatsappUrl = `https://wa.me/${config.whatsappNumbers.consult
      }?text=${encodeURI(whatsappMessage)}`;

    const html = getEmailTemplate(
      EmailTypeEnum.CONSULT_APPOINTMENT_BOOKING_CONFIRMATION_EMAIL,
      {
        firstName: consultAppointmentBookingInfo.firstName,
        referenceNumber: consultAppointmentBookingInfo.referenceNumber,
        whatsappUrl: whatsappUrl,
      }
    );

    await sendEmail("consult", to, subject, html);
  } catch (error: unknown) {
    logger.error(error);
  }
}

async function sendConsultInstructorBookingReportEmail(
  consultInstructorBookingInfo: HydratedConsultInstructorBooking
) {
  try {
    const to = config.emails.consult.to;
    const subject = `Consult Instructor Booking Summary - ${consultInstructorBookingInfo.firstName} ${consultInstructorBookingInfo.lastName}`;
    const html = getEmailTemplate(
      EmailTypeEnum.CONSULT_INSTRUCTOR_BOOKING_REPORT_EMAIL,
      consultInstructorBookingInfo
    );

    await sendEmail("admin", to, subject, html);
  } catch (error: unknown) {
    logger.error(error);
  }
}

async function sendConsultInstructorBookingConfirmationEmail(
  consultInstructorBookingInfo: HydratedConsultInstructorBooking
) {
  try {
    const to = consultInstructorBookingInfo.email;
    const subject = `✅ Consult Instructor Request Received – Ref #${consultInstructorBookingInfo.referenceNumber}`;

    const whatsappMessage = `I recently submitted an instructor booking form and wanted to get an update on it. — Ref: ${consultInstructorBookingInfo.referenceNumber}, Name: ${consultInstructorBookingInfo.firstName} ${consultInstructorBookingInfo.lastName},  Contact: ${consultInstructorBookingInfo.phone}, Email: ${consultInstructorBookingInfo.email}.`;
    const whatsappUrl = `https://wa.me/${config.whatsappNumbers.consult
      }?text=${encodeURI(whatsappMessage)}`;

    const html = getEmailTemplate(
      EmailTypeEnum.CONSULT_INSTRUCTOR_BOOKING_CONFIRMATION_EMAIL,
      {
        firstName: consultInstructorBookingInfo.firstName,
        referenceNumber: consultInstructorBookingInfo.referenceNumber,
        whatsappUrl: whatsappUrl,
      }
    );

    await sendEmail("consult", to, subject, html);
  } catch (error: unknown) {
    logger.error(error);
  }
}

async function sendAccountVerificationEmail(to: string, code: string) {
  try {
    const subject = "Account Verification";
    const html = getEmailTemplate(EmailTypeEnum.ACCOUNT_VERIFICATION_EMAIL, {
      code,
      expirationMinutes: config.otp.verifyAccountExpirationMinutes,
    });
    await sendEmail("info", to, subject, html);
  } catch (error: unknown) {
    logger.error(error);
  }
}

async function sendAccountVerifiedEmail(to: string) {
  try {
    const subject = "Welcome to AD Express Community";
    const html = getEmailTemplate(EmailTypeEnum.ACCOUNT_VERIFIED_EMAIL);
    await sendEmail("info", to, subject, html);
  } catch (error: unknown) {
    logger.error(error);
  }
}

async function sendResetPasswordEmail(to: string, code: string) {
  try {
    const subject = "Reset Password";
    const html = getEmailTemplate(EmailTypeEnum.RESET_PASSWORD_EMAIL, {
      code,
      expirationMinutes: config.otp.resetPasswordExpirationMinutes,
    });
    await sendEmail("info", to, subject, html);
  } catch (error: unknown) {
    logger.error(error);
  }
}

async function sendEventBookingConfirmationEmail(
  eventDoc: HydratedEvent,
  eventBookingDoc: HydratedEventBooking
) {
  try {
    const subject = `✅ Event Booking Confirmed – Ref #${eventBookingDoc.referenceNumber}`;

    const tickets = await Promise.all(
      eventBookingDoc.tickets.map(async (ticket) => {
        const qrUrl = await qrService.getQrUrlFromCloud(ticket.id);

        return {
          variant: ticket.variant,
          price:
            ticket.price === 0
              ? "Free"
              : `${eventBookingDoc.currency ? getCurrencySymbol(eventBookingDoc.currency) : ""}${ticket.price}`,
          qrUrl,
        };
      })
    );

    const ticketToken = generateToken(eventBookingDoc.id, TokenEnum.TICKET_VIEW, new Date(Date.now() + 1000 * 60 * 60 * 24 * 30), config.jwt.secrets.eventTicket);
    const ticketUrl = `${config.clientDomains.event.replace(/\/+$/, "")}/tickets/${encodeURIComponent(ticketToken)}`;

    const html = getEmailTemplate(EmailTypeEnum.EVENT_BOOKING_CONFIRMATION, {
      referenceNumber: eventBookingDoc.referenceNumber,
      eventName: eventDoc.title,
      eventStartDate: `${formatInTimeZone(
        eventDoc.schedule.occurrences[0]?.start,
        eventDoc.schedule.timezone,
        "EEE, dd MMM yyyy, hh:mm aa"
      )} (${getTzAbbreviation(eventDoc.schedule.timezone)})`,
      eventVenue: eventDoc.venue.name,
      tickets,
      paymentMethod: eventBookingDoc.payment.method,
      totalAmount:
        eventBookingDoc.totalAmount === 0
          ? "0"
          : `${eventBookingDoc.currency ? getCurrencySymbol(eventBookingDoc.currency) : ""}${eventBookingDoc.totalAmount}`,
      totalBookingFee:
        eventBookingDoc.totalBookingFee === 0
          ? "0"
          : `${eventBookingDoc.currency ? getCurrencySymbol(eventBookingDoc.currency) : ""}${eventBookingDoc.totalBookingFee}`,
      customMessage: undefined,
      ticketUrl,
    });

    await sendEmail("events", eventBookingDoc.customer.email, subject, html);
  } catch (error: unknown) {
    logger.error(error);
  }
}

async function sendEventGuestInvitationEmail(
  eventDoc: HydratedEvent,
  eventBookingDoc: HydratedEventBooking
) {
  try {
    const subject = `🎉 You're Invited to ${eventDoc.title}`;

    const tickets = await Promise.all(
      eventBookingDoc.tickets.map(async (ticket) => {
        const qrUrl = await qrService.getQrUrlFromCloud(ticket.id);

        return {
          variant: ticket.variant,
          price: "Free",
          qrUrl,
        };
      })
    );

    const ticketToken = generateToken(eventBookingDoc.id, TokenEnum.TICKET_VIEW, new Date(Date.now() + 1000 * 60 * 60 * 24 * 30), config.jwt.secrets.eventTicket);
    const ticketUrl = `${config.clientDomains.event.replace(/\/+$/, "")}/tickets/${encodeURIComponent(ticketToken)}`;

    const html = getEmailTemplate(EmailTypeEnum.EVENT_GUEST_INVITATION, {
      referenceNumber: eventBookingDoc.referenceNumber,
      eventName: eventDoc.title,
      eventStartDate: `${formatInTimeZone(
        eventDoc.schedule.occurrences[0]?.start,
        eventDoc.schedule.timezone,
        "EEE, dd MMM yyyy, hh:mm aa"
      )} (${getTzAbbreviation(eventDoc.schedule.timezone)})`,
      eventVenue: eventDoc.venue.name,
      tickets,
      ticketUrl,
    });

    await sendEmail("events", eventBookingDoc.customer.email, subject, html);
  } catch (error: unknown) {
    logger.error(error);
  }
}

async function sendMortgageBrokerInquiryEmail(
  inquiryInfo: inquiryValidation.DispatchMortgageBrokerInquiry["body"]
) {
  try {
    const to = config.emails.inquiry.to;
    const subject = `Mortgage Broker's Inquiry Summary - ${inquiryInfo.firstName} ${inquiryInfo.lastName}`;
    const html = getEmailTemplate(
      EmailTypeEnum.MORTGAGE_BROKER_INQUIRY_EMAIL,
      inquiryInfo
    );

    await sendEmail("admin", to, subject, html);
  } catch (error: unknown) {
    logger.error(error);
  }
}

async function sendTravelInquiryEmail(
  travelInquiryInfo: inquiryValidation.DispatchTravelInquiryRequest["body"]
) {
  try {
    const to = config.emails.travel.to;
    const subject = `Travel Inquiry Summary - ${travelInquiryInfo.firstName} ${travelInquiryInfo.lastName}`;
    const html = getEmailTemplate(
      EmailTypeEnum.TRAVEL_INQUIRY_EMAIL,
      travelInquiryInfo
    );

    await sendEmail("admin", to, subject, html);
  } catch (error: unknown) {
    logger.error(error);
  }
}

async function sendConsultInquiryEmail(
  consultInquiryInfo: inquiryValidation.DispatchConsultInquiryRequest["body"]
) {
  try {
    const to = config.emails.consult.to;
    const subject = `Consult Inquiry Summary - ${consultInquiryInfo.firstName} ${consultInquiryInfo.lastName}`;
    const html = getEmailTemplate(
      EmailTypeEnum.CONSULT_INQUIRY_EMAIL,
      consultInquiryInfo
    );

    await sendEmail("admin", to, subject, html);
  } catch (error: unknown) {
    logger.error(error);
  }
}

async function sendAgentAccountCreationEmail(
  agentInfo: {
    name: string;
    email: string;
    moduleId: string;
    password: string;
  }
) {
  try {
    const to = agentInfo.email;
    const subject = "Welcome to ADXPS Agent Portal - Your Account is Ready";

    const loginUrl = `${config.clientDomains.admin}/login`;

    const html = getEmailTemplate(EmailTypeEnum.AGENT_ACCOUNT_CREATION_EMAIL, {
      name: agentInfo.name,
      email: agentInfo.email,
      module: agentInfo.moduleId,
      password: agentInfo.password,
      loginUrl: loginUrl,
    });

    await sendEmail("info", to, subject, html);
  } catch (error: unknown) {
    logger.error(error);
  }
}

async function sendAgentInvitationEmail(info: {
  name: string;
  email: string;
  module: string;
  setPasswordUrl: string;
}) {
  try {
    const html = getEmailTemplate(EmailTypeEnum.AGENT_INVITATION_EMAIL, info);
    await sendEmail("info", info.email, "You're invited to join the ADXPS Agent Portal", html);
  } catch (error: unknown) {
    logger.error(error);
  }
}

async function sendAgentReferralInvitationEmail(info: {
  name: string;
  email: string;
  module: string;
  signupUrl: string;
}) {
  try {
    const html = getEmailTemplate(EmailTypeEnum.AGENT_REFERRAL_INVITATION_EMAIL, info);
    await sendEmail("info", info.email, "You're invited to connect with ADXPS", html);
  } catch (error: unknown) {
    logger.error(error);
  }
}

async function sendOrganizerAccountCreationEmail(info: {
  name: string;
  email: string;
  setPasswordUrl: string;
}) {
  try {
    const html = getEmailTemplate(EmailTypeEnum.ORGANISER_ACCOUNT_CREATION_EMAIL, {
      name: info.name,
      email: info.email,
      setPasswordUrl: info.setPasswordUrl,
    });
    await sendEmail("info", info.email, "Your ADXPS Organiser Account is Ready - Set Your Password", html);
  } catch (error: unknown) {
    logger.error(error);
  }
}

async function sendOrganizerRequestSubmissionEmail(info: {
  name: string;
  email: string;
}) {
  try {
    const html = getEmailTemplate(EmailTypeEnum.ORGANISER_REQUEST_SUBMISSION_EMAIL, {
      name: info.name,
    });
    await sendEmail("events", info.email, "Your ADXPS Organiser Application Has Been Received", html);
  } catch (error: unknown) {
    logger.error(error);
  }
}

async function sendOrganizerRequestRejectionEmail(info: {
  name: string;
  email: string;
  rejectionReason: string;
}) {
  try {
    const html = getEmailTemplate(EmailTypeEnum.ORGANISER_REQUEST_REJECTION_EMAIL, {
      name: info.name,
      rejectionReason: info.rejectionReason,
    });
    await sendEmail("events", info.email, "Update on Your ADXPS Organiser Application", html);
  } catch (error: unknown) {
    logger.error(error);
  }
}

async function sendPasswordChangeNotification(to: string) {
  try {
    const subject = "Password Changed Successfully";
    const html = getEmailTemplate(EmailTypeEnum.PASSWORD_CHANGE_NOTIFICATION_EMAIL);
    await sendEmail("info", to, subject, html);
  } catch (error: unknown) {
    logger.error(error);
  }
}

async function sendEventContactMessageConfirmationEmail(contactMessage: any) {
  try {
    const to = contactMessage.email;
    const subject = `Thank you for your event inquiry - Reference #${contactMessage.referenceNumber}`;

    const html = getEmailTemplate(
      EmailTypeEnum.EVENT_CONTACT_MESSAGE_CONFIRMATION,
      {
        firstName: contactMessage.firstName,
        email: contactMessage.email,
        phone: contactMessage.phone,
        helpType: contactMessage.helpType || 'Event Inquiry',
        referenceNumber: contactMessage.referenceNumber,
      }
    );

    await sendEmail("events", to, subject, html);
  } catch (error: unknown) {
    logger.error('Failed to send event contact message confirmation email', error);
  }
}

async function sendEventContactMessageAdminNotificationEmail(contactMessage: any) {
  try {
    const to = config.emails.inquiry.to;
    const subject = `Event Contact - ${contactMessage.firstName} ${contactMessage.lastName}`;

    const html = getEmailTemplate(
      EmailTypeEnum.GENERAL_INQUIRY_EMAIL,
      {
        firstName: contactMessage.firstName,
        lastName: contactMessage.lastName,
        email: contactMessage.email,
        phone: contactMessage.phone,
        purpose: contactMessage.helpType || 'Event Inquiry',
        notes: contactMessage.message,
      }
    );

    await sendEmail("support", to, subject, html);
  } catch (error: unknown) {
    logger.error('Failed to send event contact message admin notification email', error);
  }
}

async function sendKirtanSaanjhVolunteerConfirmationEmail(
  volunteer: HydratedKirtanSaanjhVolunteer
) {
  try {
    const subject = "Thank You for Volunteering at Kirtan Saanjh!";
    const html = getEmailTemplate(
      EmailTypeEnum.KIRTAN_SAA_NJH_VOLUNTEER_CONFIRMATION,
      {
        firstName: volunteer.firstName,
        contactNumber: volunteer.contactNumber,
        email: volunteer.email,
        helpArea: volunteer.helpArea,
      }
    );
    await sendEmail("kirtan", volunteer.email, subject, html);
  } catch (error: unknown) {
    logger.error("Failed to send volunteer confirmation email", error);
  }
}

async function sendKirtanSaanjhVolunteerReportEmail(
  volunteer: HydratedKirtanSaanjhVolunteer
) {
  try {
    const to = config.emails.kirtan.to;
    const subject = "New Volunteer Registration - Kirtan Saanjh";
    const html = getEmailTemplate(
      EmailTypeEnum.KIRTAN_SAA_NJH_VOLUNTEER_REPORT,
      {
        firstName: volunteer.firstName,
        contactNumber: volunteer.contactNumber,
        email: volunteer.email,
        helpArea: volunteer.helpArea,
        notes: volunteer.notes,
      }
    );
    await sendEmail("kirtan", to, subject, html);
  } catch (error: unknown) {
    logger.error("Failed to send volunteer report email", error);
  }
}

async function sendKirtanSaanjhPartnerConfirmationEmail(
  partner: HydratedKirtanSaanjhPartner
) {
  try {
    const subject = "Partnership Application Received - Kirtan Saanjh";
    const html = getEmailTemplate(
      EmailTypeEnum.KIRTAN_SAA_NJH_PARTNER_CONFIRMATION,
      {
        firstName: partner.firstName,
        organisationName: partner.organisationName,
        email: partner.email,
        partnerType: partner.partnerType,
        website: partner.website,
      }
    );
    await sendEmail("kirtan", partner.email, subject, html);
  } catch (error: unknown) {
    logger.error("Failed to send partner confirmation email", error);
  }
}

async function sendKirtanSaanjhPartnerReportEmail(
  partner: HydratedKirtanSaanjhPartner
) {
  try {
    const to = config.emails.kirtan.to;
    const subject = "New Partnership Application - Kirtan Saanjh";
    const html = getEmailTemplate(
      EmailTypeEnum.KIRTAN_SAA_NJH_PARTNER_REPORT,
      {
        firstName: partner.firstName,
        organisationName: partner.organisationName,
        email: partner.email,
        organisationDetails: partner.organisationDetails,
        website: partner.website,
        partnerType: partner.partnerType,
        interestMessage: partner.interestMessage,
        notes: partner.notes,
      }
    );
    await sendEmail("kirtan", to, subject, html);
  } catch (error: unknown) {
    logger.error("Failed to send partner report email", error);
  }
}

async function sendKirtanSaanjhDonationReceiptEmail(
  contribution: HydratedKirtanSaanjhDonation
) {
  try {
    const subject = "Thank You for Your Contribution - Kirtan Saanjh";
    const html = getEmailTemplate(
      EmailTypeEnum.KIRTAN_SAA_NJH_DONATION_RECEIPT,
      {
        donorName: contribution.donorName,
        donorEmail: contribution.donorEmail,
        amount: contribution.amount,
        currency: contribution.currency || "AUD",
        horacShare: contribution.horacShare,
        paidAt: contribution.payment.paidAt
          ? formatInTimeZone(
            contribution.payment.paidAt,
            "Australia/Sydney",
            "dd MMM yyyy, h:mm a"
          )
          : "N/A",
      }
    );
    await sendEmail("kirtan", contribution.donorEmail, subject, html);
  } catch (error: unknown) {
    logger.error("Failed to send contribution receipt email", error);
  }
}

export {
  sendTaxFilingReportEmail,
  sendTaxFilingConfirmationEmail,
  sendTaxExpertBookingReportEmail,
  sendTaxExpertBookingConfirmationEmail,
  sendTravelFlightBookingReportEmail,
  sendTravelFlightBookingConfirmationEmail,
  sendTravelPackageBookingReportEmail,
  sendTravelPackageBookingConfirmationEmail,
  sendConsultAppointmentBookingReportEmail,
  sendConsultAppointmentBookingConfirmationEmail,
  sendConsultInstructorBookingReportEmail,
  sendConsultInstructorBookingConfirmationEmail,
  sendAccountVerificationEmail,
  sendAccountVerifiedEmail,
  sendResetPasswordEmail,
  sendEventBookingConfirmationEmail,
  sendEventGuestInvitationEmail,
  sendEventContactMessageConfirmationEmail,
  sendEventContactMessageAdminNotificationEmail,
  sendGeneralInquiryEmail,
  sendMortgageBrokerInquiryEmail,
  sendTravelInquiryEmail,
  sendConsultInquiryEmail,
  sendAgentAccountCreationEmail,
  sendAgentInvitationEmail,
  sendAgentReferralInvitationEmail,
  sendOrganizerAccountCreationEmail,
  sendOrganizerRequestSubmissionEmail,
  sendOrganizerRequestRejectionEmail,
  sendPasswordChangeNotification,
  sendKirtanSaanjhVolunteerConfirmationEmail,
  sendKirtanSaanjhVolunteerReportEmail,
  sendKirtanSaanjhPartnerConfirmationEmail,
  sendKirtanSaanjhPartnerReportEmail,
  sendKirtanSaanjhDonationReceiptEmail,
};
