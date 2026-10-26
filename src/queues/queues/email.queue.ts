import { Queue } from "bullmq";
import { QUEUES } from "../index";
import { createQueue, createWorker, addJob } from "../queue.service";
import { sendEmail } from "../jobs/shared/sendEmail.job";
import { sendConsultConfirmation } from "../jobs/consult/sendConfirmation.job";
import { sendTaxationConfirmation } from "../jobs/taxation/sendConfirmation.job";
import { sendTravelBookingReceipt } from "../jobs/travel/sendBookingReceipt.job";
import { sendKirtanSaanjhConfirmation } from "../jobs/kirtan-saanjh/sendConfirmation.job";
import * as emailService from "../../services/email.service";
import { logger } from "../../utils/logger";

let queue: Queue | null = null;

function getQueue(): Queue {
  if (!queue) {
    queue = createQueue(QUEUES.EMAIL);
  }
  return queue;
}

export function startEmailWorker(): void {
  createWorker(QUEUES.EMAIL, async (job) => {
    const { name, data } = job;

    switch (name) {
      case "send-email":
        await sendEmail(data);
        break;
      case "consult-confirmation":
        await sendConsultConfirmation(data);
        break;
      case "taxation-confirmation":
        await sendTaxationConfirmation(data);
        break;
      case "travel-receipt":
        await sendTravelBookingReceipt(data);
        break;
      case "kirtan-saanjh-confirmation":
        await sendKirtanSaanjhConfirmation(data);
        break;
      case "inquiry":
        if (data.type === "general") {
          await emailService.sendGeneralInquiryEmail(data.data);
        } else if (data.type === "mortgage") {
          await emailService.sendMortgageBrokerInquiryEmail(data.data);
        } else if (data.type === "travel") {
          await emailService.sendTravelInquiryEmail(data.data);
        } else if (data.type === "consult") {
          await emailService.sendConsultInquiryEmail(data.data);
        }
        break;
      case "account-verification":
        await emailService.sendAccountVerificationEmail(data.email, data.code);
        break;
      case "account-verified":
        await emailService.sendAccountVerifiedEmail(data.email);
        break;
      case "reset-password":
        await emailService.sendResetPasswordEmail(data.email, data.code);
        break;
      case "password-change":
        await emailService.sendPasswordChangeNotification(data.email);
        break;
      case "agent-account-creation":
        await emailService.sendAgentAccountCreationEmail(data);
        break;
      case "agent-invitation":
        await emailService.sendAgentInvitationEmail(data);
        break;
      case "agent-referral-invitation":
        await emailService.sendAgentReferralInvitationEmail(data);
        break;
      case "organizer-account-creation":
        await emailService.sendOrganizerAccountCreationEmail(data);
        break;
      case "organizer-request-submission":
        await emailService.sendOrganizerRequestSubmissionEmail(data);
        break;
      case "organizer-request-rejection":
        await emailService.sendOrganizerRequestRejectionEmail(data);
        break;
      case "event-booking-confirmation":
        await emailService.sendEventBookingConfirmationEmail(data.eventDoc, data.eventBookingDoc);
        break;
      case "event-guest-invitation":
        await emailService.sendEventGuestInvitationEmail(data.eventDoc, data.eventBookingDoc);
        break;
      case "event-contact-confirmation":
        await emailService.sendEventContactMessageConfirmationEmail(data);
        break;
      case "event-contact-admin-notification":
        await emailService.sendEventContactMessageAdminNotificationEmail(data);
        break;
      case "kirtan-contribution-receipt":
        await emailService.sendKirtanSaanjhDonationReceiptEmail(data);
        break;
      case "tax-filing-confirmation":
        await emailService.sendTaxFilingConfirmationEmail(data);
        break;
      default:
        logger.warn(`Unknown email job: ${name}`);
    }
  });
}

export async function dispatchEmail(payload: {
  from: string | { name: string; address: string };
  to: string | { name: string; address: string } | (string | { name: string; address: string })[];
  subject: string;
  html: string;
  attachments?: { filename: string; content: Buffer | string }[];
}): Promise<void> {
  await addJob(getQueue(), "send-email", payload);
}

export async function dispatchDomainEmail(
  jobName:
    | "consult-confirmation"
    | "taxation-confirmation"
    | "travel-receipt"
    | "kirtan-saanjh-confirmation"
    | "inquiry"
    | "event-booking-confirmation"
    | "event-guest-invitation"
    | "event-contact-confirmation"
    | "event-contact-admin-notification"
    | "kirtan-contribution-receipt"
    | "tax-filing-confirmation",
  data: any
): Promise<void> {
  await addJob(getQueue(), jobName, data);
}

export async function dispatchAuthEmail(
  jobName:
    | "account-verification"
    | "account-verified"
    | "reset-password"
    | "password-change"
    | "agent-account-creation"
    | "agent-invitation"
    | "agent-referral-invitation"
    | "organizer-account-creation"
    | "organizer-request-submission"
    | "organizer-request-rejection",
  data: any
): Promise<void> {
  await addJob(getQueue(), jobName, data);
}

export { getQueue as getEmailQueue };
