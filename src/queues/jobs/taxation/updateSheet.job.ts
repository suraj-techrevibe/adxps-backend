import { HydratedTaxFiling } from "../../../models";
import * as googleSheetService from "../../../services/googlesheet.service";

interface TaxationSheetPayload {
  filing: HydratedTaxFiling;
}

export async function updateTaxationSheet(
  payload: TaxationSheetPayload
): Promise<void> {
  await googleSheetService.updateTaxFilingSheet(payload.filing);
}
