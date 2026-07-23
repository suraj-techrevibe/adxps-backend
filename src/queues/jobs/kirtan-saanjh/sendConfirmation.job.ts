import {
  HydratedKirtanSaanjhVolunteer,
  HydratedKirtanSaanjhPartner,
  HydratedKirtanSaanjhDonation,
} from "../../../models";
import * as emailService from "../../../services/email.service";

interface KirtanSaanjhConfirmationPayload {
  type:
    | "volunteer-confirmation"
    | "volunteer-report"
    | "partner-confirmation"
    | "partner-report"
    | "donation-receipt";
  data:
    | HydratedKirtanSaanjhVolunteer
    | HydratedKirtanSaanjhPartner
    | HydratedKirtanSaanjhDonation;
}

export async function sendKirtanSaanjhConfirmation(
  payload: KirtanSaanjhConfirmationPayload
): Promise<void> {
  const { type, data } = payload;

  if (type === "volunteer-confirmation") {
    await emailService.sendKirtanSaanjhVolunteerConfirmationEmail(
      data as HydratedKirtanSaanjhVolunteer
    );
  } else if (type === "volunteer-report") {
    await emailService.sendKirtanSaanjhVolunteerReportEmail(
      data as HydratedKirtanSaanjhVolunteer
    );
  } else if (type === "partner-confirmation") {
    await emailService.sendKirtanSaanjhPartnerConfirmationEmail(
      data as HydratedKirtanSaanjhPartner
    );
  } else if (type === "partner-report") {
    await emailService.sendKirtanSaanjhPartnerReportEmail(
      data as HydratedKirtanSaanjhPartner
    );
  } else {
    await emailService.sendKirtanSaanjhDonationReceiptEmail(
      data as HydratedKirtanSaanjhDonation
    );
  }
}
