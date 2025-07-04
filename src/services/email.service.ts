import path from "path";
import { readFileSync } from "fs";
import Handlebars from "handlebars";
import Mail, { Address } from "nodemailer/lib/mailer";

import {
  HydratedTaxExpertBooking,
  HydratedTaxFiling,
  HydratedTravelFlightBooking,
  HydratedTravelPackageBooking,
} from "../models";
import { logger } from "../utils/logger";
import { config } from "../constants/config";
import { EmailTypeEnum } from "../lib/enums";
import { transport } from "../utils/nodemailer";
import { DispatchInquiryRequest } from "../validations/inquiry.validation";
import { SubmitTravelContactRequest } from "../validations/travel.validation";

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

    case EmailTypeEnum.TRAVEL_CONTACT_EMAIL:
      source = readFileSync(
        path.join(__dirname, "../templates/travelContact.template.html"),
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
    const subject = `✅ Tax Filing Form Received – Reference #${taxFilingInfo.referenceNumber}`;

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
    const subject = `Tax Expert Booking Report – ${taxExpertBookingInfo.firstName} ${taxExpertBookingInfo.lastName} Ref #${taxExpertBookingInfo.referenceNumber}`;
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

async function sendInquiryEmail(inquiryInfo: DispatchInquiryRequest["body"]) {
  try {
    const from = {
      name: "AD Admin",
      address: config.emails.inquiry.from,
    };
    const to = config.emails.inquiry.to;
    const subject = `General Inquiry Summary - ${inquiryInfo.firstName} ${inquiryInfo.lastName}`;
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
      address: config.emails.travel.to[0],
    };
    const to = travelFlightBookingInfo.email;
    const subject = `✅ Travel Flight Booking Form Received – Reference #${travelFlightBookingInfo.referenceNumber}`;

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
    const subject = `Travel Package Booking Report - ${travelPackageBookingInfo.firstName} ${travelPackageBookingInfo.lastName} Ref #${travelPackageBookingInfo.referenceNumber}`;
    const html = getEmailTemplate(
      EmailTypeEnum.TRAVEL_PACKAGE_BOOKING_REPORT_EMAIL,
      {
        referenceNumber: travelPackageBookingInfo.referenceNumber,
        firstName: travelPackageBookingInfo.firstName,
        lastName: travelPackageBookingInfo.lastName,
        phone: travelPackageBookingInfo.phone,
        email: travelPackageBookingInfo.email,
        address: travelPackageBookingInfo.address,
        packageName: travelPackageBookingInfo.packageName,
        duration: travelPackageBookingInfo.duration,
        destinationLocation: travelPackageBookingInfo.destinationLocation,
        departureDate: travelPackageBookingInfo.departureDate,
        passengers: {
          adults: travelPackageBookingInfo.passengers
            ? travelPackageBookingInfo.passengers.adults.join(", ")
            : "",
          children: travelPackageBookingInfo.passengers
            ? travelPackageBookingInfo.passengers.children.join(", ")
            : "",
          infants: travelPackageBookingInfo.passengers
            ? travelPackageBookingInfo.passengers.infants.join(", ")
            : "",
        },
        includeAirportPickup: travelPackageBookingInfo.includeAirportPickup,
        includeHotelBooking: travelPackageBookingInfo.includeHotelBooking,
        notes: travelPackageBookingInfo.notes,
      }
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
    const subject = `✅ Travel Package Booking Form Received – Reference #${travelPackageBookingInfo.referenceNumber}`;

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

async function sendTravelContactEmail(
  travelContactInfo: SubmitTravelContactRequest["body"]
) {
  try {
    const from = {
      name: "AD Admin",
      address: config.emails.travel.from,
    };
    const to = config.emails.travel.to;
    const subject = `Travel Contact Summary - ${travelContactInfo.firstName} ${travelContactInfo.lastName}`;
    const html = getEmailTemplate(
      EmailTypeEnum.TRAVEL_CONTACT_EMAIL,
      travelContactInfo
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
  sendTravelPackageBookingReportEmail,
  sendTravelPackageBookingConfirmationEmail,
  sendTravelContactEmail,
};
