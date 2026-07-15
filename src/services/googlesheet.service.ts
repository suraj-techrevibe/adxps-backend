import path from "path";
import { google } from "googleapis";

import {
  HydratedConsultAppointmentBooking,
  HydratedConsultInstructorBooking,
  HydratedTaxExpertBooking,
  HydratedTaxFiling,
  HydratedTravelFlightBooking,
  HydratedTravelPackageBooking,
} from "../models";
import { logger } from "../utils/logger";
import { config } from "../constants/config";
import { TravelTypeEnum } from "../lib/enums";
import { inquiryValidation } from "../validations";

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
    const range = `${config.googleSheets.taxation.pages.taxFiling}!A:AN`;
    const spreadsheetId = config.googleSheets.taxation.id;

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
        taxFilingInfo.hasMedicare === null
          ? ""
          : taxFilingInfo.hasMedicare
            ? "Yes"
            : "No",
        taxFilingInfo.workPosition,
        taxFilingInfo.taxFileNumber,
        taxFilingInfo.numberOfJobsOnTax.toString(),
        taxFilingInfo.abn.hasIncomeOnABN ? "Yes" : "No",
        taxFilingInfo.abn.abnNumber ?? "",
        taxFilingInfo.abn.incomeOnABN?.toString() ?? "",
        taxFilingInfo.abn.totalClaimableExpenses?.toString() ?? "",
        taxFilingInfo.shareMarket.hasShareMarketTrade ? "Yes" : "No",
        taxFilingInfo.shareMarket.incomeOnShareMarket?.toString() ?? "",
        taxFilingInfo.spouse.hasSpouseForFullYear ? "Yes" : "No",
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
        taxFilingInfo.notes ?? "",
        taxFilingInfo.createdAt,
        taxFilingInfo.payment.status,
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
    throw error;
  }
}

async function updateTaxExpertBookingSheet(
  taxExpertBookingInfo: HydratedTaxExpertBooking
) {
  try {
    const range = `${config.googleSheets.taxation.pages.expertBooking}!A:I`;
    const spreadsheetId = config.googleSheets.taxation.id;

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
    throw error;
  }
}

async function updateSimpleTravelFlightBookingSheet(
  travelFlightBookingInfo: HydratedTravelFlightBooking
) {
  try {
    const range = `${config.googleSheets.travel.pages.flightBooking}!A:P`;
    const spreadsheetId = config.googleSheets.travel.id;

    const dealInfo = travelFlightBookingInfo.deal
      ? `${travelFlightBookingInfo.deal.airlines} \n${travelFlightBookingInfo.deal.departureDate} ${travelFlightBookingInfo.deal.returnDate ? `- ${travelFlightBookingInfo.deal.returnDate}` : ""} \n$${travelFlightBookingInfo.deal.price}`
      : "";

    const values = [
      // [
      //   "Reference Number",
      //   "Deal Info",
      //   "First Name",
      //   "Last Name",
      //   "Phone",
      //   "Email",
      //   "Trave Type",
      //   "Ticket Category",
      //   "Departure Location",
      //   "Destination Location",
      //   "Departure Date",
      //   "Return Date",
      //   "Adults",
      //   "Children",
      //   "Infants",
      //   "Notes",
      //   "Submitted At",
      // ],
      [
        travelFlightBookingInfo.referenceNumber,
        dealInfo,
        travelFlightBookingInfo.firstName,
        travelFlightBookingInfo.lastName,
        travelFlightBookingInfo.phone,
        travelFlightBookingInfo.email,
        travelFlightBookingInfo.travelType,
        travelFlightBookingInfo.segments.length
          ? travelFlightBookingInfo.segments[0].ticketCategory
          : "",
        travelFlightBookingInfo.segments.length
          ? travelFlightBookingInfo.segments[0].departureLocation
          : "",
        travelFlightBookingInfo.segments.length
          ? travelFlightBookingInfo.segments[0].destinationLocation
          : "",
        travelFlightBookingInfo.segments.length
          ? travelFlightBookingInfo.segments[0].departureDate
          : "",
        travelFlightBookingInfo.returnDate ?? "",
        travelFlightBookingInfo.segments.length &&
        travelFlightBookingInfo.segments[0].passengers
          ? travelFlightBookingInfo.segments[0].passengers.adults.join(", ")
          : "",
        travelFlightBookingInfo.segments.length &&
        travelFlightBookingInfo.segments[0].passengers
          ? travelFlightBookingInfo.segments[0].passengers.children.join(", ")
          : "",
        travelFlightBookingInfo.segments.length &&
        travelFlightBookingInfo.segments[0].passengers
          ? travelFlightBookingInfo.segments[0].passengers.infants.join(", ")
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
    throw error;
  }
}

async function updateMultiTravelFlightBookingSheet(
  travelFlightBookingInfo: HydratedTravelFlightBooking
) {
  try {
    const range = `${config.googleSheets.travel.pages.multiFlightBooking}!A:I`;
    const spreadsheetId = config.googleSheets.travel.id;

    const segmentsCombined = travelFlightBookingInfo.segments
      .map((segment, index) => {
        const adultsCombined = segment.passengers?.adults.join(", ") ?? "";
        const childrenCombined = segment.passengers?.children.join(", ") ?? "";
        const infantsCombined = segment.passengers?.infants.join(", ") ?? "";

        let text = `Ticket Category: ${segment.ticketCategory} \nDeparture Location: ${segment.departureLocation} \nDestination Location: ${segment.destinationLocation} \nDeparture Date: ${segment.departureDate} \nAdults: ${adultsCombined} \nChildren: ${childrenCombined} \nInfants: ${infantsCombined}`;

        if (travelFlightBookingInfo.segments.length > 1) {
          text = `Flight ${index + 1} \n` + text;
        }
        return text;
      })
      .join("\n\n");

    const dealInfo = travelFlightBookingInfo.deal
      ? `${travelFlightBookingInfo.deal.airlines} \n${travelFlightBookingInfo.deal.departureDate} ${travelFlightBookingInfo.deal.returnDate ? `- ${travelFlightBookingInfo.deal.returnDate}` : ""} \n$${travelFlightBookingInfo.deal.price}`
      : "";

    const values = [
      // [
      //   "Reference Number",
      //   "Deal Info",
      //   "First Name",
      //   "Last Name",
      //   "Phone",
      //   "Email",
      //   "Trave Type",
      //   "Segments",
      //   "Notes",
      //   "Submitted At",
      // ],
      [
        travelFlightBookingInfo.referenceNumber,
        dealInfo,
        travelFlightBookingInfo.firstName,
        travelFlightBookingInfo.lastName,
        travelFlightBookingInfo.phone,
        travelFlightBookingInfo.email,
        travelFlightBookingInfo.travelType,
        segmentsCombined,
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
    throw error;
  }
}

async function updateTravelFlightBookingSheet(
  travelFlightBookingInfo: HydratedTravelFlightBooking
) {
  if (travelFlightBookingInfo.travelType === TravelTypeEnum.MULTI_CITY) {
    return updateMultiTravelFlightBookingSheet(travelFlightBookingInfo);
  } else {
    return updateSimpleTravelFlightBookingSheet(travelFlightBookingInfo);
  }
}

async function updateTravelPackageBookingSheet(
  travelPackageBookingInfo: HydratedTravelPackageBooking
) {
  try {
    const range = `${config.googleSheets.travel.pages.packageBooking}!A:Q`;
    const spreadsheetId = config.googleSheets.travel.id;

    const values = [
      // [
      //   "Reference Number",
      //   "First Name",
      //   "Last Name",
      //   "Phone",
      //   "Email",
      //   "Address",
      //   "Package Name",
      //   "Duration",
      //   "Destination Location",
      //   "Departure Date",
      //   "Adults",
      //   "Children",
      //   "Infants",
      //   "Include Airport Pickup",
      //   "Include Hotel Booking",
      //   "Notes",
      //   "Submitted At",
      // ],
      [
        travelPackageBookingInfo.referenceNumber,
        travelPackageBookingInfo.firstName,
        travelPackageBookingInfo.lastName,
        travelPackageBookingInfo.phone,
        travelPackageBookingInfo.email,
        travelPackageBookingInfo.address,
        travelPackageBookingInfo.packageName,
        travelPackageBookingInfo.duration,
        travelPackageBookingInfo.destinationLocation,
        travelPackageBookingInfo.departureDate,
        travelPackageBookingInfo.passengers
          ? travelPackageBookingInfo.passengers.adults.join(", ")
          : "",
        travelPackageBookingInfo.passengers
          ? travelPackageBookingInfo.passengers.children.join(", ")
          : "",
        travelPackageBookingInfo.passengers
          ? travelPackageBookingInfo.passengers.infants.join(", ")
          : "",
        travelPackageBookingInfo.includeAirportPickup ? "Yes" : "No",
        travelPackageBookingInfo.includeHotelBooking ? "Yes" : "No",
        travelPackageBookingInfo.notes ?? "",
        travelPackageBookingInfo.createdAt,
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
    throw error;
  }
}

async function updateConsultAppointmentBookingSheet(
  consultAppointmentBookingInfo: HydratedConsultAppointmentBooking
) {
  try {
    const range = `${config.googleSheets.consult.pages.appointmentBooking}!A:K`;
    const spreadsheetId = config.googleSheets.consult.id;

    const values = [
      // [
      //   "Reference Number",
      //   "Appointment Type",
      //   "Scheduled At"
      //   "First Name",
      //   "Last Name",
      //   "Phone",
      //   "Email",
      //   "Address"
      //   "Service",
      //   "Notes",
      //   "Submitted At",
      // ],
      [
        consultAppointmentBookingInfo.referenceNumber,
        consultAppointmentBookingInfo.appointmentType,
        consultAppointmentBookingInfo.scheduledAt,
        consultAppointmentBookingInfo.firstName,
        consultAppointmentBookingInfo.lastName,
        consultAppointmentBookingInfo.phone,
        consultAppointmentBookingInfo.email,
        consultAppointmentBookingInfo.address,
        consultAppointmentBookingInfo.service,
        consultAppointmentBookingInfo.notes,
        consultAppointmentBookingInfo.createdAt,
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
    throw error;
  }
}

async function updateConsultInstructorBookingSheet(
  consultInstructorBookingInfo: HydratedConsultInstructorBooking
) {
  try {
    const range = `${config.googleSheets.consult.pages.instructorBooking}!A:N`;
    const spreadsheetId = config.googleSheets.consult.id;

    const values = [
      // [
      //   "Reference Number",
      //   "Appointment Type",
      //   "Scheduled At"
      //   "First Name",
      //   "Last Name",
      //   "Phone",
      //   "Email",
      //   "Address"
      //   "Service",
      //   "Desired Score",
      //   "Goal",
      //   "Class Mode",
      //   "Notes",
      //   "Submitted At",
      // ],
      [
        consultInstructorBookingInfo.referenceNumber,
        consultInstructorBookingInfo.appointmentType,
        consultInstructorBookingInfo.scheduledAt,
        consultInstructorBookingInfo.firstName,
        consultInstructorBookingInfo.lastName,
        consultInstructorBookingInfo.phone,
        consultInstructorBookingInfo.email,
        consultInstructorBookingInfo.address,
        consultInstructorBookingInfo.service,
        consultInstructorBookingInfo.desiredScore,
        consultInstructorBookingInfo.goal,
        consultInstructorBookingInfo.classMode,
        consultInstructorBookingInfo.notes ?? "",
        consultInstructorBookingInfo.createdAt,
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
    throw error;
  }
}

async function updateConsultInquirySheet(
  consultInstructorBookingInfo: inquiryValidation.DispatchConsultInquiryRequest["body"]
) {
  try {
    const range = `${config.googleSheets.consult.pages.inquiry}!A:G`;
    const spreadsheetId = config.googleSheets.consult.id;

    const values = [
      // [
      //   "First Name",
      //   "Last Name",
      //   "Phone",
      //   "Email",
      //   "Purpose",
      //   "Notes",
      //   "Submitted At",
      // ],
      [
        consultInstructorBookingInfo.firstName,
        consultInstructorBookingInfo.lastName,
        consultInstructorBookingInfo.phone,
        consultInstructorBookingInfo.email,
        consultInstructorBookingInfo.purpose,
        consultInstructorBookingInfo.notes ?? "",
        new Date().toISOString(),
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
    throw error;
  }
}

async function updateMortgageBrokerInquirySheet(
  inquiryInfo: inquiryValidation.DispatchMortgageBrokerInquiry["body"]
) {
  try {
    const range = `${config.googleSheets.taxation.pages.mortgageBroker}!A:G`;
    const spreadsheetId = config.googleSheets.taxation.id;

    const values = [
      // [
      //   "First Name",
      //   "Last Name",
      //   "Phone",
      //   "Email",
      //   "Purpose",
      //   "Notes",
      //   "Submitted At",
      // ],
      [
        inquiryInfo.firstName,
        inquiryInfo.lastName,
        inquiryInfo.phone,
        inquiryInfo.email,
        inquiryInfo.purpose,
        inquiryInfo.notes ?? "",
        new Date().toISOString(),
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
    throw error;
  }
}

async function updateLoanInquirySheet(
  inquiryInfo: {
    name: string;
    email: string;
    phone: string;
    loanType?: string | null;
    loanAmount?: number | null;
    source: string;
  }
) {
  try {
    const spreadsheetId = config.googleSheets.taxation.id;
    const sheetName = config.googleSheets.taxation.pages.mortgageBroker;

    const values = [[
      inquiryInfo.name.split(" ")[0] ?? inquiryInfo.name,
      inquiryInfo.name.split(" ").slice(1).join(" ") || "",
      inquiryInfo.phone,
      inquiryInfo.email,
      inquiryInfo.loanType ?? "N/A",
      `Source: ${inquiryInfo.source}${inquiryInfo.loanAmount ? `, Amount: $${inquiryInfo.loanAmount.toLocaleString()}` : ""}`,
      new Date().toISOString(),
    ]];

    const googleSheetsInstance = getGoogleSheetSInstance();
    return await googleSheetsInstance.spreadsheets.values.append({
      spreadsheetId,
      range: sheetName,
      valueInputOption: "USER_ENTERED",
      requestBody: {
        values,
      },
    });
  } catch (error) {
    logger.error(error);
    throw error;
  }
}

export {
  updateTaxFilingSheet,
  updateTaxExpertBookingSheet,
  updateTravelFlightBookingSheet,
  updateTravelPackageBookingSheet,
  updateConsultAppointmentBookingSheet,
  updateConsultInstructorBookingSheet,
  updateConsultInquirySheet,
  updateMortgageBrokerInquirySheet,
  updateLoanInquirySheet,
};
