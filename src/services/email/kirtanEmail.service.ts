import { formatInTimeZone } from "date-fns-tz";

import {
  HydratedKirtanSaanjhVolunteer,
  HydratedKirtanSaanjhPartner,
  HydratedKirtanSaanjhDonation,
} from "../../models";
import { logger } from "../../utils/logger";
import { config } from "../../constants/config";
import { EmailTypeEnum } from "../../lib/enums";
import { getEmailTemplate, sendEmail } from "./emailSender.service";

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
  sendKirtanSaanjhVolunteerConfirmationEmail,
  sendKirtanSaanjhVolunteerReportEmail,
  sendKirtanSaanjhPartnerConfirmationEmail,
  sendKirtanSaanjhPartnerReportEmail,
  sendKirtanSaanjhDonationReceiptEmail,
};
