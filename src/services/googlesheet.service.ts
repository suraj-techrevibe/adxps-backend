import { google } from "googleapis";
import path from "path";

import { logger } from "../utils/logger";
import { config } from "../constants/config";
import { HydratedTaxation } from "../models";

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

async function updateTaxationSheet(taxationInfo: HydratedTaxation) {
  try {
    const range = `${config.gooleSheets.taxation.page}!A:AN`;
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
        taxationInfo.referenceNumber,
        taxationInfo.title,
        taxationInfo.firstName,
        taxationInfo.middleName ?? "",
        taxationInfo.lastName,
        taxationInfo.dateOfBirth,
        taxationInfo.gender,
        taxationInfo.address.streetAddress,
        taxationInfo.address.city,
        taxationInfo.address.state,
        taxationInfo.address.postalCode,
        taxationInfo.phone,
        taxationInfo.email,
        taxationInfo.visaStatus,
        taxationInfo.hasMedicare?.toString() ?? "",
        taxationInfo.workPosition,
        taxationInfo.taxFileNumber,
        taxationInfo.numberOfJobsOnTax.toString(),

        taxationInfo.abn.hasIncomeOnABN.toString(),
        taxationInfo.abn.abnNumber ?? "",
        taxationInfo.abn.incomeOnABN?.toString() ?? "",
        taxationInfo.abn.totalClaimableExpenses?.toString() ?? "",

        taxationInfo.shareMarket.hasShareMarketTrade.toString(),
        taxationInfo.shareMarket.incomeOnShareMarket?.toString() ?? "",

        taxationInfo.spouse.hasSpouseForFullYear.toString(),
        taxationInfo.spouse.firstName ?? "",
        taxationInfo.spouse.lastName ?? "",
        taxationInfo.spouse.dateOfBirth ?? "",
        taxationInfo.spouse.numberOfChildren?.toString() ?? "",
        taxationInfo.spouse.taxFileNumber ?? "",
        taxationInfo.spouse.hasResidency?.toString() ?? "",
        taxationInfo.spouse.taxableIncome?.toString() ?? "",

        taxationInfo.bank.bankName,
        taxationInfo.bank.bsbNumber,
        taxationInfo.bank.accountNumber,
        taxationInfo.bank.accountHolderName,

        taxationInfo.identificationDoc,
        taxationInfo.paymentDoc,
        taxationInfo.notes ?? "",
        taxationInfo.createdAt,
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
    console.log(error);
    logger.error("Failed to update taxation sheet");
  }
}

export { updateTaxationSheet };
