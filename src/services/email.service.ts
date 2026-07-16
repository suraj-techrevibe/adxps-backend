import path from "path";
import { readFileSync } from "fs";
import { formatInTimeZone } from "date-fns-tz";
import Mail, { Address } from "nodemailer/lib/mailer";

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
import { transport } from "../utils/nodemailer";
import { inquiryValidation } from "../validations";
import { getTzAbbreviation } from "../helpers/getTzAbbreviation";
import { getCurrencySymbol } from "../helpers/getCurrencySymbol";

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

async function sendEmail(
  from: string | Address,
  to: string | Address | string[] | Address[],
  subject: string,
  html: string,
  attachments?: Mail.Attachment[]
) {
  const fromStr = typeof from === "string" ? from : `${from.name} <${from.address}>`;
  const toStr = typeof to === "string" ? to : Array.isArray(to) ? to.join(", ") : `${(to as Address).name} <${(to as Address).address}>`;
  const options: Mail.Options = { from, html, subject, to, attachments };
  logger.info(`[sendEmail] Sending | to="${toStr}" | subject="${subject}" | from="${fromStr}"`);
  try {
    await transport.sendMail(options);
    logger.info(`[sendEmail] Delivered | to="${toStr}" | subject="${subject}"`);
  } catch (err) {
    const msg = err instanceof Error ? `${err.message}\n${err.stack}` : String(err);
    logger.error(`[sendEmail] Failed | to="${toStr}" | subject="${subject}" | error=${msg}`);
    throw err;
  }
}

async function sendTaxFilingReportEmail(taxFilingInfo: HydratedTaxFiling) {
  try {
    const from = {
      name: "AD Admin",
      address: config.emails.taxation.from,
    };
    const to = config.emails.taxation.to;
    const subject = `Tax Filing Report – ${taxFilingInfo.firstName} ${taxFilingInfo.lastName} - Ref #${taxFilingInfo.referenceNumber}`;
    const html = getEmailTemplate(
      EmailTypeEnum.TAX_FILING_REPORT_EMAIL,
      taxFilingInfo
    );

    await sendEmail(from, to, subject, html);
  } catch (error: unknown) {
    logger.error(error);
  }
}

async function sendTaxFilingConfirmationEmail(
  taxFilingInfo: HydratedTaxFiling
) {
  try {
    const from = {
      name: "AD Tax",
      address: config.emails.taxation.to[0],
    };
    const to = taxFilingInfo.email;
    const subject = `✅ Tax Filing Form Received – Ref #${taxFilingInfo.referenceNumber}`;

    const whatsappMessage = `Can I get an update on my tax return — Ref: ${taxFilingInfo.referenceNumber}, Name: ${taxFilingInfo.firstName} ${taxFilingInfo.lastName}, TFN: ${taxFilingInfo.taxFileNumber}, Contact: ${taxFilingInfo.phone}, Email: ${taxFilingInfo.email}.`;
    const whatsappUrl = `https://wa.me/${
      config.whatsappNumbers.taxation
    }?text=${encodeURI(whatsappMessage)}`;

    const html = getEmailTemplate(EmailTypeEnum.TAX_FILING_CONFIRMATION_EMAIL, {
      firstName: taxFilingInfo.firstName,
      referenceNumber: taxFilingInfo.referenceNumber,
      whatsappUrl: whatsappUrl,
    });

    await sendEmail(from, to, subject, html);
  } catch (error: unknown) {
    logger.error(error);
  }
}

async function sendTaxExpertBookingReportEmail(
  taxExpertBookingInfo: HydratedTaxExpertBooking
) {
  try {
    const from = {
      name: "AD Admin",
      address: config.emails.taxation.from,
    };
    const to = config.emails.taxation.to;
    const subject = `Tax Expert Booking Report – ${taxExpertBookingInfo.firstName} ${taxExpertBookingInfo.lastName} - Ref #${taxExpertBookingInfo.referenceNumber}`;
    const html = getEmailTemplate(
      EmailTypeEnum.TAX_EXPERT_BOOKING_REPORT_EMAIL,
      taxExpertBookingInfo
    );

    await sendEmail(from, to, subject, html);
  } catch (error: unknown) {
    logger.error(error);
  }
}

async function sendTaxExpertBookingConfirmationEmail(
  taxExpertBookingInfo: HydratedTaxExpertBooking
) {
  try {
    const from = {
      name: "AD Tax",
      address: config.emails.taxation.to[0],
    };
    const to = taxExpertBookingInfo.email;
    const subject = "📞 Your Call Back Request is Confirmed – AD Tax";

    const whatsappMessage = `I recently submitted a call back form and wanted to get an update on it. — Ref: ${taxExpertBookingInfo.referenceNumber}, Name: ${taxExpertBookingInfo.firstName} ${taxExpertBookingInfo.lastName},  Contact: ${taxExpertBookingInfo.phone}, Email: ${taxExpertBookingInfo.email}.`;
    const whatsappUrl = `https://wa.me/${
      config.whatsappNumbers.taxation
    }?text=${encodeURI(whatsappMessage)}`;

    const html = getEmailTemplate(
      EmailTypeEnum.TAX_EXPERT_BOOKING_CONFIRMATION_EMAIL,
      {
        firstName: taxExpertBookingInfo.firstName,
        referenceNumber: taxExpertBookingInfo.referenceNumber,
        whatsappUrl: whatsappUrl,
      }
    );

    await sendEmail(from, to, subject, html);
  } catch (error: unknown) {
    logger.error(error);
  }
}

async function sendGeneralInquiryEmail(
  inquiryInfo: inquiryValidation.DispatchGeneralInquiryRequest["body"]
) {
  try {
    const from = {
      name: "AD Admin",
      address: config.emails.inquiry.from,
    };
    const to = config.emails.inquiry.to;
    const subject = `Inquiry Summary - ${inquiryInfo.firstName} ${inquiryInfo.lastName}`;
    const html = getEmailTemplate(
      EmailTypeEnum.GENERAL_INQUIRY_EMAIL,
      inquiryInfo
    );

    await sendEmail(from, to, subject, html);
  } catch (error: unknown) {
    logger.error(error);
  }
}

async function sendTravelFlightBookingReportEmail(
  travelFlightBookingInfo: HydratedTravelFlightBooking
) {
  try {
    const from = {
      name: "AD Admin",
      address: config.emails.travel.from,
    };
    const to = config.emails.travel.to;
    const subject = `Travel Flight Booking Report - ${travelFlightBookingInfo.firstName} ${travelFlightBookingInfo.lastName} – Ref #${travelFlightBookingInfo.referenceNumber}`;
    const html = getEmailTemplate(
      EmailTypeEnum.TRAVEL_FLIGHT_BOOKING_REPORT_EMAIL,
      travelFlightBookingInfo
    );

    await sendEmail(from, to, subject, html);
  } catch (error: unknown) {
    logger.error(error);
  }
}

async function sendTravelFlightBookingConfirmationEmail(
  travelFlightBookingInfo: HydratedTravelFlightBooking
) {
  try {
    const from = {
      name: "AD Travel",
      address: config.emails.travel.to[0],
    };
    const to = travelFlightBookingInfo.email;
    const subject = `✅ Flight Booking Request Received – Ref #${travelFlightBookingInfo.referenceNumber}`;

    const whatsappMessage = `I recently submitted a flight booking form and wanted to get an update on it. — Ref: ${travelFlightBookingInfo.referenceNumber}, Name: ${travelFlightBookingInfo.firstName} ${travelFlightBookingInfo.lastName},  Contact: ${travelFlightBookingInfo.phone}, Email: ${travelFlightBookingInfo.email}.`;
    const whatsappUrl = `https://wa.me/${
      config.whatsappNumbers.travel
    }?text=${encodeURI(whatsappMessage)}`;

    const html = getEmailTemplate(
      EmailTypeEnum.TRAVEL_FLIGHT_BOOKING_CONFIRMATION_EMAIL,
      {
        firstName: travelFlightBookingInfo.firstName,
        referenceNumber: travelFlightBookingInfo.referenceNumber,
        whatsappUrl: whatsappUrl,
      }
    );

    await sendEmail(from, to, subject, html);
  } catch (error: unknown) {
    logger.error(error);
  }
}

async function sendTravelPackageBookingReportEmail(
  travelPackageBookingInfo: HydratedTravelPackageBooking
) {
  try {
    const from = {
      name: "AD Admin",
      address: config.emails.travel.from,
    };
    const to = config.emails.travel.to;
    const subject = `Travel Package Booking Report - ${travelPackageBookingInfo.firstName} ${travelPackageBookingInfo.lastName} - Ref #${travelPackageBookingInfo.referenceNumber}`;
    const html = getEmailTemplate(
      EmailTypeEnum.TRAVEL_PACKAGE_BOOKING_REPORT_EMAIL,
      travelPackageBookingInfo
    );

    await sendEmail(from, to, subject, html);
  } catch (error: unknown) {
    logger.error(error);
  }
}

async function sendTravelPackageBookingConfirmationEmail(
  travelPackageBookingInfo: HydratedTravelPackageBooking
) {
  try {
    const from = {
      name: "AD Travel",
      address: config.emails.travel.to[0],
    };
    const to = travelPackageBookingInfo.email;
    const subject = `✅ Travel Package Request Received – Ref #${travelPackageBookingInfo.referenceNumber}`;

    const whatsappMessage = `I recently submitted a package booking form and wanted to get an update on it. — Ref: ${travelPackageBookingInfo.referenceNumber}, Name: ${travelPackageBookingInfo.firstName} ${travelPackageBookingInfo.lastName},  Contact: ${travelPackageBookingInfo.phone}, Email: ${travelPackageBookingInfo.email}.`;
    const whatsappUrl = `https://wa.me/${
      config.whatsappNumbers.travel
    }?text=${encodeURI(whatsappMessage)}`;

    const html = getEmailTemplate(
      EmailTypeEnum.TRAVEL_PACKAGE_BOOKING_CONFIRMATION_EMAIL,
      {
        firstName: travelPackageBookingInfo.firstName,
        referenceNumber: travelPackageBookingInfo.referenceNumber,
        whatsappUrl: whatsappUrl,
      }
    );

    await sendEmail(from, to, subject, html);
  } catch (error: unknown) {
    logger.error(error);
  }
}

async function sendConsultAppointmentBookingReportEmail(
  consultAppointmentBookingInfo: HydratedConsultAppointmentBooking
) {
  try {
    const from = {
      name: "AD Admin",
      address: config.emails.consult.from,
    };
    const to = config.emails.consult.to;
    const subject = `Consult Appointment Booking Summary - ${consultAppointmentBookingInfo.firstName} ${consultAppointmentBookingInfo.lastName}`;
    const html = getEmailTemplate(
      EmailTypeEnum.CONSULT_APPOINTMENT_BOOKING_REPORT_EMAIL,
      consultAppointmentBookingInfo
    );

    await sendEmail(from, to, subject, html);
  } catch (error: unknown) {
    logger.error(error);
  }
}

async function sendConsultAppointmentBookingConfirmationEmail(
  consultAppointmentBookingInfo: HydratedConsultAppointmentBooking
) {
  try {
    const from = {
      name: "AD Consult",
      address: config.emails.consult.to[0],
    };
    const to = consultAppointmentBookingInfo.email;
    const subject = `✅ Consult Appointment Request Received – Ref #${consultAppointmentBookingInfo.referenceNumber}`;

    const whatsappMessage = `I recently submitted an appointment booking form and wanted to get an update on it. — Ref: ${consultAppointmentBookingInfo.referenceNumber}, Name: ${consultAppointmentBookingInfo.firstName} ${consultAppointmentBookingInfo.lastName},  Contact: ${consultAppointmentBookingInfo.phone}, Email: ${consultAppointmentBookingInfo.email}.`;
    const whatsappUrl = `https://wa.me/${
      config.whatsappNumbers.consult
    }?text=${encodeURI(whatsappMessage)}`;

    const html = getEmailTemplate(
      EmailTypeEnum.CONSULT_APPOINTMENT_BOOKING_CONFIRMATION_EMAIL,
      {
        firstName: consultAppointmentBookingInfo.firstName,
        referenceNumber: consultAppointmentBookingInfo.referenceNumber,
        whatsappUrl: whatsappUrl,
      }
    );

    await sendEmail(from, to, subject, html);
  } catch (error: unknown) {
    logger.error(error);
  }
}

async function sendConsultInstructorBookingReportEmail(
  consultInstructorBookingInfo: HydratedConsultInstructorBooking
) {
  try {
    const from = {
      name: "AD Admin",
      address: config.emails.consult.from,
    };
    const to = config.emails.consult.to;
    const subject = `Consult Instructor Booking Summary - ${consultInstructorBookingInfo.firstName} ${consultInstructorBookingInfo.lastName}`;
    const html = getEmailTemplate(
      EmailTypeEnum.CONSULT_INSTRUCTOR_BOOKING_REPORT_EMAIL,
      consultInstructorBookingInfo
    );

    await sendEmail(from, to, subject, html);
  } catch (error: unknown) {
    logger.error(error);
  }
}

async function sendConsultInstructorBookingConfirmationEmail(
  consultInstructorBookingInfo: HydratedConsultInstructorBooking
) {
  try {
    const from = {
      name: "AD Consult",
      address: config.emails.consult.to[0],
    };
    const to = consultInstructorBookingInfo.email;
    const subject = `✅ Consult Instructor Request Received – Ref #${consultInstructorBookingInfo.referenceNumber}`;

    const whatsappMessage = `I recently submitted an instructor booking form and wanted to get an update on it. — Ref: ${consultInstructorBookingInfo.referenceNumber}, Name: ${consultInstructorBookingInfo.firstName} ${consultInstructorBookingInfo.lastName},  Contact: ${consultInstructorBookingInfo.phone}, Email: ${consultInstructorBookingInfo.email}.`;
    const whatsappUrl = `https://wa.me/${
      config.whatsappNumbers.consult
    }?text=${encodeURI(whatsappMessage)}`;

    const html = getEmailTemplate(
      EmailTypeEnum.CONSULT_INSTRUCTOR_BOOKING_CONFIRMATION_EMAIL,
      {
        firstName: consultInstructorBookingInfo.firstName,
        referenceNumber: consultInstructorBookingInfo.referenceNumber,
        whatsappUrl: whatsappUrl,
      }
    );

    await sendEmail(from, to, subject, html);
  } catch (error: unknown) {
    logger.error(error);
  }
}

async function sendAccountVerificationEmail(to: string, code: string) {
  try {
    const from = {
      name: "AD Express Services",
      address: config.emails.auth.from,
    };
    const subject = "Account Verification";
    const html = getEmailTemplate(EmailTypeEnum.ACCOUNT_VERIFICATION_EMAIL, {
      code,
      expirationMinutes: config.otp.verifyAccountExpirationMinutes,
    });
    await sendEmail(from, to, subject, html);
  } catch (error: unknown) {
    logger.error(error);
  }
}

async function sendAccountVerifiedEmail(to: string) {
  try {
    const from = {
      name: "AD Express Services",
      address: config.emails.auth.from,
    };
    const subject = "Welcome to AD Express Community";
    const html = getEmailTemplate(EmailTypeEnum.ACCOUNT_VERIFIED_EMAIL);
    await sendEmail(from, to, subject, html);
  } catch (error: unknown) {
    logger.error(error);
  }
}

async function sendResetPasswordEmail(to: string, code: string) {
  try {
    const from = {
      name: "AD Express Services",
      address: config.emails.auth.from,
    };
    const subject = "Reset Password";
    const html = getEmailTemplate(EmailTypeEnum.RESET_PASSWORD_EMAIL, {
      code,
      expirationMinutes: config.otp.resetPasswordExpirationMinutes,
    });
    await sendEmail(from, to, subject, html);
  } catch (error: unknown) {
    logger.error(error);
  }
}

async function sendEventBookingConfirmationEmail(
  eventDoc: HydratedEvent,
  eventBookingDoc: HydratedEventBooking
) {
  try {
    const from = {
      name: "AD Events",
      address: config.emails.event.to[0],
    };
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
    });

    await sendEmail(from, eventBookingDoc.customer.email, subject, html);
  } catch (error: unknown) {
    logger.error(error);
  }
}

async function sendEventGuestInvitationEmail(
  eventDoc: HydratedEvent,
  eventBookingDoc: HydratedEventBooking
) {
  try {
    const from = {
      name: "ADXPS Events",
      address: config.emails.event.to[0],
    };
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
    });

    await sendEmail(from, eventBookingDoc.customer.email, subject, html);
  } catch (error: unknown) {
    logger.error(error);
  }
}

async function sendMortgageBrokerInquiryEmail(
  inquiryInfo: inquiryValidation.DispatchMortgageBrokerInquiry["body"]
) {
  try {
    const from = {
      name: "AD Admin",
      address: config.emails.inquiry.from,
    };
    const to = config.emails.inquiry.to;
    const subject = `Mortgage Broker's Inquiry Summary - ${inquiryInfo.firstName} ${inquiryInfo.lastName}`;
    const html = getEmailTemplate(
      EmailTypeEnum.MORTGAGE_BROKER_INQUIRY_EMAIL,
      inquiryInfo
    );

    await sendEmail(from, to, subject, html);
  } catch (error: unknown) {
    logger.error(error);
  }
}

async function sendTravelInquiryEmail(
  travelInquiryInfo: inquiryValidation.DispatchTravelInquiryRequest["body"]
) {
  try {
    const from = {
      name: "AD Admin",
      address: config.emails.travel.from,
    };
    const to = config.emails.travel.to;
    const subject = `Travel Inquiry Summary - ${travelInquiryInfo.firstName} ${travelInquiryInfo.lastName}`;
    const html = getEmailTemplate(
      EmailTypeEnum.TRAVEL_INQUIRY_EMAIL,
      travelInquiryInfo
    );

    await sendEmail(from, to, subject, html);
  } catch (error: unknown) {
    logger.error(error);
  }
}

async function sendConsultInquiryEmail(
  consultInquiryInfo: inquiryValidation.DispatchConsultInquiryRequest["body"]
) {
  try {
    const from = {
      name: "AD Admin",
      address: config.emails.consult.from,
    };
    const to = config.emails.consult.to;
    const subject = `Consult Inquiry Summary - ${consultInquiryInfo.firstName} ${consultInquiryInfo.lastName}`;
    const html = getEmailTemplate(
      EmailTypeEnum.CONSULT_INQUIRY_EMAIL,
      consultInquiryInfo
    );

    await sendEmail(from, to, subject, html);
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
    const from = {
      name: "AD Express Services",
      address: config.emails.auth.from,
    };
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

    await sendEmail(from, to, subject, html);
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
    const from = {
      name: "AD Express Services",
      address: config.emails.auth.from,
    };
    const html = getEmailTemplate(EmailTypeEnum.ORGANISER_ACCOUNT_CREATION_EMAIL, {
      name: info.name,
      email: info.email,
      setPasswordUrl: info.setPasswordUrl,
    });
    await sendEmail(from, info.email, "Your ADXPS Organiser Account is Ready - Set Your Password", html);
  } catch (error: unknown) {
    logger.error(error);
  }
}

async function sendOrganizerRequestSubmissionEmail(info: {
  name: string;
  email: string;
}) {
  try {
    const from = {
      name: "AD Events",
      address: config.emails.event.to[0],
    };
    const html = getEmailTemplate(EmailTypeEnum.ORGANISER_REQUEST_SUBMISSION_EMAIL, {
      name: info.name,
    });
    await sendEmail(from, info.email, "Your ADXPS Organiser Application Has Been Received", html);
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
    const from = {
      name: "AD Events",
      address: config.emails.event.to[0],
    };
    const html = getEmailTemplate(EmailTypeEnum.ORGANISER_REQUEST_REJECTION_EMAIL, {
      name: info.name,
      rejectionReason: info.rejectionReason,
    });
    await sendEmail(from, info.email, "Update on Your ADXPS Organiser Application", html);
  } catch (error: unknown) {
    logger.error(error);
  }
}

async function sendPasswordChangeNotification(to: string) {
  try {
    const from = {
      name: "AD Express Services",
      address: config.emails.auth.from,
    };
    const subject = "Password Changed Successfully";
    const html = getEmailTemplate(EmailTypeEnum.PASSWORD_CHANGE_NOTIFICATION_EMAIL);
    await sendEmail(from, to, subject, html);
  } catch (error: unknown) {
    logger.error(error);
  }
}

async function sendEventContactMessageConfirmationEmail(contactMessage: any) {
  try {
    const from = {
      name: "ADXPS Events",
      address: config.emails.event.from,
    };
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

    await sendEmail(from, to, subject, html);
  } catch (error: unknown) {
    logger.error('Failed to send event contact message confirmation email', error);
  }
}

async function sendEventContactMessageAdminNotificationEmail(contactMessage: any) {
  try {
    const from = {
      name: "ADXPS Support",
      address: config.emails.inquiry.from,
    };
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

    await sendEmail(from, to, subject, html);
  } catch (error: unknown) {
    logger.error('Failed to send event contact message admin notification email', error);
  }
}

async function sendKirtanSaanjhVolunteerConfirmationEmail(
  volunteer: HydratedKirtanSaanjhVolunteer
) {
  try {
    const from = {
      name: "Kirtan Saanjh",
      address: config.emails.kirtan.from,
    };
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
    await sendEmail(from, volunteer.email, subject, html);
  } catch (error: unknown) {
    logger.error("Failed to send volunteer confirmation email", error);
  }
}

async function sendKirtanSaanjhVolunteerReportEmail(
  volunteer: HydratedKirtanSaanjhVolunteer
) {
  try {
    const from = {
      name: "Kirtan Saanjh",
      address: config.emails.kirtan.from,
    };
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
    await sendEmail(from, to, subject, html);
  } catch (error: unknown) {
    logger.error("Failed to send volunteer report email", error);
  }
}

async function sendKirtanSaanjhPartnerConfirmationEmail(
  partner: HydratedKirtanSaanjhPartner
) {
  try {
    const from = {
      name: "Kirtan Saanjh",
      address: config.emails.kirtan.from,
    };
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
    await sendEmail(from, partner.email, subject, html);
  } catch (error: unknown) {
    logger.error("Failed to send partner confirmation email", error);
  }
}

async function sendKirtanSaanjhPartnerReportEmail(
  partner: HydratedKirtanSaanjhPartner
) {
  try {
    const from = {
      name: "Kirtan Saanjh",
      address: config.emails.kirtan.from,
    };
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
    await sendEmail(from, to, subject, html);
  } catch (error: unknown) {
    logger.error("Failed to send partner report email", error);
  }
}

async function sendKirtanSaanjhDonationReceiptEmail(
  donation: HydratedKirtanSaanjhDonation
) {
  try {
    const from = {
      name: "Kirtan Saanjh",
      address: config.emails.kirtan.from,
    };
    const subject = "Thank You for Your Donation - Kirtan Saanjh";
    const donorName = donation.donorName || "Valued Supporter";
    const donorEmail = donation.donorEmail || "";
    logger.info(`[sendKirtanSaanjhDonationReceiptEmail] Preparing email for donorName="${donorName}" donorEmail="${donorEmail}"`);
    const html = getEmailTemplate(
      EmailTypeEnum.KIRTAN_SAA_NJH_DONATION_RECEIPT,
      {
        donorName,
        donorEmail,
        amount: donation.amount,
        currencySymbol: "$",
        horacShare: donation.horacShare,
        paidAt: donation.payment.paidAt
          ? formatInTimeZone(
              donation.payment.paidAt,
              "Australia/Sydney",
              "dd MMM yyyy, h:mm a"
            )
          : "N/A",
      }
    );
    if (!donorEmail) {
      logger.warn("[sendKirtanSaanjhDonationReceiptEmail] No donor email to send to — skipping");
      return;
    }
    await sendEmail(from, donorEmail, subject, html);
  } catch (error: unknown) {
    const msg = error instanceof Error ? `${error.message}\n${error.stack}` : String(error);
    logger.error(`[sendKirtanSaanjhDonationReceiptEmail] Failed | error=${msg}`);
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
