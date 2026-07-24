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
    | "inquiry",
  data: any
): Promise<void> {
  await addJob(getQueue(), jobName, data);
}

export { getQueue as getEmailQueue };
