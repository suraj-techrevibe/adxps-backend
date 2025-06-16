import { google } from "googleapis";
import path from "path";

import { logger } from "../utils/logger";
import { config } from "../constants/config";
import {
  HydratedTaxExpertBooking,
  HydratedTaxFiling,
  HydratedTravelFlightBooking,
} from "../models";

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

async function updateTaxFilingSheet(taxFilingInfo: HydratedTaxFiling) {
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
        taxFilingInfo.referenceNumber,
        taxFilingInfo.title,
        taxFilingInfo.firstName,
        taxFilingInfo.middleName ?? "",
        taxFilingInfo.lastName,
        taxFilingInfo.dateOfBirth,
        taxFilingInfo.gender,
        taxFilingInfo.address.streetAddress,
        taxFilingInfo.address.city,
        taxFilingInfo.address.state,
        taxFilingInfo.address.postalCode,
        taxFilingInfo.phone,
        taxFilingInfo.email,
        taxFilingInfo.visaStatus,
        taxFilingInfo.hasMedicare?.toString() ?? "",
        taxFilingInfo.workPosition,
        taxFilingInfo.taxFileNumber,
        taxFilingInfo.numberOfJobsOnTax.toString(),

        taxFilingInfo.abn.hasIncomeOnABN.toString(),
        taxFilingInfo.abn.abnNumber ?? "",
        taxFilingInfo.abn.incomeOnABN?.toString() ?? "",
        taxFilingInfo.abn.totalClaimableExpenses?.toString() ?? "",

        taxFilingInfo.shareMarket.hasShareMarketTrade.toString(),
        taxFilingInfo.shareMarket.incomeOnShareMarket?.toString() ?? "",

        taxFilingInfo.spouse.hasSpouseForFullYear.toString(),
        taxFilingInfo.spouse.firstName ?? "",
        taxFilingInfo.spouse.lastName ?? "",
        taxFilingInfo.spouse.dateOfBirth ?? "",
        taxFilingInfo.spouse.numberOfChildren?.toString() ?? "",
        taxFilingInfo.spouse.taxFileNumber ?? "",
        taxFilingInfo.spouse.hasResidency?.toString() ?? "",
        taxFilingInfo.spouse.taxableIncome?.toString() ?? "",

        taxFilingInfo.bank.bankName,
        taxFilingInfo.bank.bsbNumber,
        taxFilingInfo.bank.accountNumber,
        taxFilingInfo.bank.accountHolderName,

        taxFilingInfo.identificationDoc,
        taxFilingInfo.paymentDoc,
        taxFilingInfo.notes ?? "",
        taxFilingInfo.createdAt,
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

async function updateTaxExpertBookingSheet(
  taxExpertBookingInfo: HydratedTaxExpertBooking
) {
  try {
    const range = `${config.gooleSheets.taxation.pages.expertBooking}!A:I`;
    const spreadsheetId = config.gooleSheets.taxation.id;

    const values = [
      // [
      //   "Reference Number",
      //   "First Name",
      //   "Last Name",
      //   "Phone",
      //   "Email",
      //   "City",
      //   "State",
      //   "Notes",
      //   "Submitted At",
      // ],
      [
        taxExpertBookingInfo.referenceNumber,
        taxExpertBookingInfo.firstName,
        taxExpertBookingInfo.lastName,
        taxExpertBookingInfo.phone,
        taxExpertBookingInfo.email,
        taxExpertBookingInfo.city,
        taxExpertBookingInfo.state,
        taxExpertBookingInfo.notes ?? "",
        taxExpertBookingInfo.createdAt,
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

async function updateTravelFlightBookingSheet(
  travelFlightBookingInfo: HydratedTravelFlightBooking
) {
  try {
    const range = `${config.gooleSheets.travel.pages.travelFlightBooking}!A:I`;
    const spreadsheetId = config.gooleSheets.travel.id;

    const values = [
      [
        "Reference Number",
        "First Name",
        "Last Name",
        "Phone",
        "Email",
        "Trave Type",
        "Ticket Category",
        "Departure Location",
        "Destination Location",
        "Departure Date",
        "Return Date",
        "Adults",
        "Children",
        "Infants",
        "Notes",
        "Submitted At",
      ],
      [
        travelFlightBookingInfo.referenceNumber,
        travelFlightBookingInfo.firstName,
        travelFlightBookingInfo.lastName,
        travelFlightBookingInfo.phone,
        travelFlightBookingInfo.email,
        travelFlightBookingInfo.travelType,
        travelFlightBookingInfo.ticketCategory,
        travelFlightBookingInfo.departureLocation,
        travelFlightBookingInfo.destinationLocation,
        travelFlightBookingInfo.departureDate,
        travelFlightBookingInfo.returnDate ?? "",
        travelFlightBookingInfo.passengers
          ? travelFlightBookingInfo.passengers.adults.join(", ")
          : "",
        travelFlightBookingInfo.passengers
          ? travelFlightBookingInfo.passengers.children.join(", ")
          : "",
        travelFlightBookingInfo.passengers
          ? travelFlightBookingInfo.passengers.infants.join(", ")
          : "",
        travelFlightBookingInfo.notes ?? "",
        travelFlightBookingInfo.createdAt,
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

export {
  updateTaxFilingSheet,
  updateTaxExpertBookingSheet,
  updateTravelFlightBookingSheet,
};
