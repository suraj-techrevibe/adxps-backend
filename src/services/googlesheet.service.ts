import { google } from "googleapis";
import path from "path";

import { logger } from "../utils/logger";
import { config } from "../constants/config";
import { HydratedTaxFiling } from "../models";

function getGoogleSheetSInstance() {
  const scopes = ["https://www.googleapis.com/auth/spreadsheets"];
  const keyFile = path.resolve(__dirname, "../../credentials.json");

  const googleAuth = new google.auth.GoogleAuth({
    keyFile,
    scopes,
  });

  return google.sheets({
    version: "v4",
    auth: googleAuth,
  });
}

async function updateTaxFilingSheet(fileTaxFormInfo: HydratedTaxFiling) {
  try {
    const range = `${config.gooleSheets.taxation.pages.taxFiling}!A:AN`;
    const spreadsheetId = config.gooleSheets.taxation.id;

    const values = [
      // [
      //   "Reference Number",
      //   "Title",
      //   "First Name",
      //   "Middle Name",
      //   "Last Name",
      //   "DOB",
      //   "Gender",
      //   "Street Address",
      //   "City",
      //   "State",
      //   "Postal Code",
      //   "Phone",
      //   "Email",
      //   "Visa Status",
      //   "Has Medicare",
      //   "Work Position",
      //   "Tax File Number",
      //   "Jobs on Tax",
      //   "Has income on ABN?",
      //   "ABN Number",
      //   "ABN Income",
      //   "ABN Expenses",
      //   "Has trade in shares?",
      //   "Share Income",
      //   "Has spouse for full year?",
      //   "Spouse First Name",
      //   "Spouse Last Name",
      //   "Spouse DOB",
      //   "Number of Children",
      //   "Spouse TFN",
      //   "Spouse Residency",
      //   "Spouse Income",
      //   "Bank Name",
      //   "BSB",
      //   "Account No",
      //   "Account Holder",
      //   "ID Document Url",
      //   "Payment Document Url",
      //   "Notes",
      //   "Submitted At",
      // ],
      [
        fileTaxFormInfo.referenceNumber,
        fileTaxFormInfo.title,
        fileTaxFormInfo.firstName,
        fileTaxFormInfo.middleName ?? "",
        fileTaxFormInfo.lastName,
        fileTaxFormInfo.dateOfBirth,
        fileTaxFormInfo.gender,
        fileTaxFormInfo.address.streetAddress,
        fileTaxFormInfo.address.city,
        fileTaxFormInfo.address.state,
        fileTaxFormInfo.address.postalCode,
        fileTaxFormInfo.phone,
        fileTaxFormInfo.email,
        fileTaxFormInfo.visaStatus,
        fileTaxFormInfo.hasMedicare?.toString() ?? "",
        fileTaxFormInfo.workPosition,
        fileTaxFormInfo.taxFileNumber,
        fileTaxFormInfo.numberOfJobsOnTax.toString(),

        fileTaxFormInfo.abn.hasIncomeOnABN.toString(),
        fileTaxFormInfo.abn.abnNumber ?? "",
        fileTaxFormInfo.abn.incomeOnABN?.toString() ?? "",
        fileTaxFormInfo.abn.totalClaimableExpenses?.toString() ?? "",

        fileTaxFormInfo.shareMarket.hasShareMarketTrade.toString(),
        fileTaxFormInfo.shareMarket.incomeOnShareMarket?.toString() ?? "",

        fileTaxFormInfo.spouse.hasSpouseForFullYear.toString(),
        fileTaxFormInfo.spouse.firstName ?? "",
        fileTaxFormInfo.spouse.lastName ?? "",
        fileTaxFormInfo.spouse.dateOfBirth ?? "",
        fileTaxFormInfo.spouse.numberOfChildren?.toString() ?? "",
        fileTaxFormInfo.spouse.taxFileNumber ?? "",
        fileTaxFormInfo.spouse.hasResidency?.toString() ?? "",
        fileTaxFormInfo.spouse.taxableIncome?.toString() ?? "",

        fileTaxFormInfo.bank.bankName,
        fileTaxFormInfo.bank.bsbNumber,
        fileTaxFormInfo.bank.accountNumber,
        fileTaxFormInfo.bank.accountHolderName,

        fileTaxFormInfo.identificationDoc,
        fileTaxFormInfo.paymentDoc,
        fileTaxFormInfo.notes ?? "",
        fileTaxFormInfo.createdAt,
      ],
    ];

    const googleSheetsInstance = getGoogleSheetSInstance();

    return await googleSheetsInstance.spreadsheets.values.append({
      spreadsheetId,
      range,
      valueInputOption: "USER_ENTERED",
      requestBody: {
        values,
      },
    });
  } catch (error) {
    logger.error(error);
  }
}

export { updateTaxFilingSheet };
