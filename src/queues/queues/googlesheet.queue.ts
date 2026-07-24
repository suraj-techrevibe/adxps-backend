import { Queue } from "bullmq";
import { QUEUES } from "../index";
import { createQueue, createWorker, addJob } from "../queue.service";
import * as googleSheetService from "../../services/googlesheet.service";
import { logger } from "../../utils/logger";

let queue: Queue | null = null;

function getQueue(): Queue {
  if (!queue) {
    queue = createQueue(QUEUES.GOOGLE_SHEET);
  }
  return queue;
}

export type GoogleSheetTarget =
  | "tax-filing"
  | "tax-expert"
  | "travel-flight"
  | "travel-package"
  | "consult-appointment"
  | "consult-instructor"
  | "consult-inquiry"
  | "mortgage-broker-inquiry"
  | "loan-inquiry";

export function startGoogleSheetWorker(): void {
  createWorker(QUEUES.GOOGLE_SHEET, async (job) => {
    const { name, data } = job;

    switch (name) {
      case "update-tax-filing-sheet":
        await googleSheetService.updateTaxFilingSheet(data);
        break;
      case "update-tax-expert-sheet":
        await googleSheetService.updateTaxExpertBookingSheet(data);
        break;
      case "update-travel-flight-sheet":
        await googleSheetService.updateTravelFlightBookingSheet(data);
        break;
      case "update-travel-package-sheet":
        await googleSheetService.updateTravelPackageBookingSheet(data);
        break;
      case "update-consult-appointment-sheet":
        await googleSheetService.updateConsultAppointmentBookingSheet(data);
        break;
      case "update-consult-instructor-sheet":
        await googleSheetService.updateConsultInstructorBookingSheet(data);
        break;
      case "update-consult-inquiry-sheet":
        await googleSheetService.updateConsultInquirySheet(data);
        break;
      case "update-mortgage-broker-inquiry-sheet":
        await googleSheetService.updateMortgageBrokerInquirySheet(data);
        break;
      case "update-loan-inquiry-sheet":
        await googleSheetService.updateLoanInquirySheet(data);
        break;
      default:
        logger.warn(`Unknown google-sheet job: ${name}`);
    }
  });
}

export async function dispatchGoogleSheetUpdate(payload: {
  sheet: GoogleSheetTarget;
  data: any;
}): Promise<void> {
  const jobName = `update-${payload.sheet}-sheet`;
  await addJob(getQueue(), jobName, payload.data);
}

export { getQueue as getGoogleSheetQueue };
