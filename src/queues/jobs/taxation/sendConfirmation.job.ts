import {
  HydratedTaxFiling,
  HydratedTaxExpertBooking,
} from "../../../models";
import * as emailService from "../../../services/email.service";

interface TaxationConfirmationPayload {
  type: "filing-confirmation" | "filing-report" | "expert-confirmation" | "expert-report";
  data: HydratedTaxFiling | HydratedTaxExpertBooking;
}

export async function sendTaxationConfirmation(
  payload: TaxationConfirmationPayload
): Promise<void> {
  const { type, data } = payload;

  if (type === "filing-confirmation") {
    await emailService.sendTaxFilingConfirmationEmail(
      data as HydratedTaxFiling
    );
  } else if (type === "filing-report") {
    await emailService.sendTaxFilingReportEmail(data as HydratedTaxFiling);
  } else if (type === "expert-confirmation") {
    await emailService.sendTaxExpertBookingConfirmationEmail(
      data as HydratedTaxExpertBooking
    );
  } else {
    await emailService.sendTaxExpertBookingReportEmail(
      data as HydratedTaxExpertBooking
    );
  }
}
