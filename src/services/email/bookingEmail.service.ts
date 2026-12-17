import { formatInTimeZone } from "date-fns-tz";

import {
  HydratedConsultAppointmentBooking,
  HydratedConsultInstructorBooking,
  HydratedTaxExpertBooking,
  HydratedTaxFiling,
  HydratedTravelFlightBooking,
  HydratedTravelPackageBooking,
} from "../../models";
import { logger } from "../../utils/logger";
import { config } from "../../constants/config";
import { EmailTypeEnum } from "../../lib/enums";
import { getTzAbbreviation } from "../../helpers/getTzAbbreviation";
import { getEmailTemplate, sendEmail } from "./emailSender.service";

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
};
