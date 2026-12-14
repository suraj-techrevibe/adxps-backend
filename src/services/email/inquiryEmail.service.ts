import { logger } from "../../utils/logger";
import { config } from "../../constants/config";
import { EmailTypeEnum } from "../../lib/enums";
import { inquiryValidation } from "../../validations";
import { getEmailTemplate, sendEmail } from "./emailSender.service";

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


export {
  sendGeneralInquiryEmail,
  sendMortgageBrokerInquiryEmail,
  sendTravelInquiryEmail,
  sendConsultInquiryEmail,
};
