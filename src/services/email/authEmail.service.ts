import { logger } from "../../utils/logger";
import { config } from "../../constants/config";
import { EmailTypeEnum } from "../../lib/enums";
import { getEmailTemplate, sendEmail } from "./emailSender.service";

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

async function sendUserInvitationEmail(info: {
  name: string;
  email: string;
  role: string;
  inviterName: string;
  inviteUrl: string;
  expirationMinutes: number;
}) {
  try {
    const html = getEmailTemplate(EmailTypeEnum.USER_INVITATION_EMAIL, info);
    await sendEmail("info", info.email, "You’re invited to ADXPS", html);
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


export {
  sendAccountVerificationEmail,
  sendAccountVerifiedEmail,
  sendResetPasswordEmail,
  sendUserInvitationEmail,
  sendOrganizerAccountCreationEmail,
  sendOrganizerRequestSubmissionEmail,
  sendOrganizerRequestRejectionEmail,
  sendPasswordChangeNotification,
};
