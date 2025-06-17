import path from "path";
import { readFileSync } from "fs";
import Handlebars from "handlebars";
import Mail, { Address } from "nodemailer/lib/mailer";

import { logger } from "../utils/logger";
import { config } from "../constants/config";
import { EmailTypeEnum } from "../lib/enums";
import { transport } from "../utils/nodemailer";
import {
  HydratedTaxExpertBooking,
  HydratedTaxFiling,
  HydratedTravelFlightBooking,
} from "../models";
import { DispatchInquiryRequest } from "../validations/inquiry.validation";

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

    case EmailTypeEnum.GENERAL_INQUIRY_EMAIL:
      source = readFileSync(
        path.join(__dirname, "../templates/generalInquiry.template.html"),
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

async function sendTaxFilingReportEmail(taxFilingInfo: HydratedTaxFiling) {
  try {
    const from = {
      name: "AD Admin",
      address: config.emails.taxation.from,
    };
    const to = config.emails.taxation.to;
    const subject = "Tax Filing Report";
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
      address: config.emails.taxation.to,
    };
    const to = taxFilingInfo.email;
    const subject = "Tax Filing Confirmation";

    const whatsappMessage = `Can I get an update on my tax return — Ref: ${taxFilingInfo.referenceNumber}, Name: ${taxFilingInfo.firstName} ${taxFilingInfo.lastName}, TFN: ${taxFilingInfo.taxFileNumber}, Visa Status: ${taxFilingInfo.visaStatus}, Work Position: ${taxFilingInfo.workPosition}, Contact: ${taxFilingInfo.phone}, Email: ${taxFilingInfo.email}.`;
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
    const subject = "Tax Expert Booking Report";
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
      address: config.emails.taxation.to,
    };
    const to = taxExpertBookingInfo.email;
    const subject = "Tax Expert Booking Confirmation";

    const whatsappMessage = `I recently submitted an expert booking form and wanted to get an update on it. — Ref: ${taxExpertBookingInfo.referenceNumber}, Name: ${taxExpertBookingInfo.firstName} ${taxExpertBookingInfo.lastName},  Contact: ${taxExpertBookingInfo.phone}, Email: ${taxExpertBookingInfo.email}.`;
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

async function sendInquiryEmail(inquiryInfo: DispatchInquiryRequest["body"]) {
  try {
    const from = {
      name: "AD Admin",
      address: config.emails.inquiry.from,
    };
    const to = config.emails.inquiry.to;
    const subject = "General Inquiry";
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
    const subject = "Travel Flight Booking Report";
    const html = getEmailTemplate(
      EmailTypeEnum.TRAVEL_FLIGHT_BOOKING_REPORT_EMAIL,
      {
        referenceNumber: travelFlightBookingInfo.referenceNumber,
        firstName: travelFlightBookingInfo.firstName,
        lastName: travelFlightBookingInfo.lastName,
        phone: travelFlightBookingInfo.phone,
        email: travelFlightBookingInfo.email,
        travelType: travelFlightBookingInfo.travelType,
        ticketCategory: travelFlightBookingInfo.ticketCategory,
        departureLocation: travelFlightBookingInfo.departureLocation,
        destinationLocation: travelFlightBookingInfo.destinationLocation,
        departureDate: travelFlightBookingInfo.departureDate,
        returnDate: travelFlightBookingInfo.returnDate,
        passengers: {
          adults: travelFlightBookingInfo.passengers
            ? travelFlightBookingInfo.passengers.adults.join(", ")
            : "",
          children: travelFlightBookingInfo.passengers
            ? travelFlightBookingInfo.passengers.children.join(", ")
            : "",
          infants: travelFlightBookingInfo.passengers
            ? travelFlightBookingInfo.passengers.infants.join(", ")
            : "",
        },
        notes: travelFlightBookingInfo.notes,
      }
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
      address: config.emails.travel.to,
    };
    const to = travelFlightBookingInfo.email;
    const subject = "Flight Booking Confirmation";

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

export {
  sendTaxFilingReportEmail,
  sendTaxFilingConfirmationEmail,
  sendTaxExpertBookingReportEmail,
  sendTaxExpertBookingConfirmationEmail,
  sendInquiryEmail,
  sendTravelFlightBookingReportEmail,
  sendTravelFlightBookingConfirmationEmail,
};
