import {
  HydratedConsultAppointmentBooking,
  HydratedConsultInstructorBooking,
  HydratedTravelFlightBooking,
  HydratedTravelPackageBooking,
} from "../models";
import { logger } from "../utils/logger";
import { config } from "../constants/config";
import { inquiryValidation } from "../validations";
import { TelegramMessageResponse } from "../lib/types";

type MessagePayload = {
  chat_id: string;
  text: string;
};

async function sendMessage(
  payload: MessagePayload
): Promise<TelegramMessageResponse> {
  const res = await fetch(
    `https://api.telegram.org/bot${config.telegram.botToken}/sendMessage`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    }
  );

  if (!res.ok) {
    throw new Error("Failed to send message");
  }

  return (await res.json()) as TelegramMessageResponse;
}

async function sendTravelFlightBookingMessage(
  travelFlightBookingInfo: HydratedTravelFlightBooking
) {
  try {
    let text = `A travel flight booking form has been submitted. \n\nRef: #${travelFlightBookingInfo.referenceNumber} \nName: ${travelFlightBookingInfo.firstName} ${travelFlightBookingInfo.lastName}  \nContact: ${travelFlightBookingInfo.phone} \nEmail: ${travelFlightBookingInfo.email} \nTravel Type: ${travelFlightBookingInfo.travelType}`;

    const segmentsText = travelFlightBookingInfo.segments
      .map((segment, index) => {
        const lines = [];
        const adultsText = (segment.passengers?.adults ?? []).join(", ");
        const childrenText = (segment.passengers?.children ?? []).join(", ");
        const infantsText = (segment.passengers?.infants ?? []).join(", ");

        if (travelFlightBookingInfo.segments.length === 1) {
          lines.push("");
        } else if (travelFlightBookingInfo.segments.length > 1) {
          lines.push(`\n\nFlight ${index + 1}`);
        }

        lines.push(
          `Ticket Category: ${segment.ticketCategory}`,
          `From: ${segment.departureLocation}`,
          `To: ${segment.destinationLocation}`,
          `Departure Date: ${segment.departureDate}`
        );

        if (adultsText.length) lines.push(`Adults: ${adultsText}`);
        if (childrenText.length) lines.push(`Children: ${childrenText}`);
        if (infantsText.length) lines.push(`Infants: ${infantsText}`);

        return lines.join("\n");
      })
      .join("");

    text += segmentsText;

    if (travelFlightBookingInfo.returnDate) {
      text += `\nReturn Date: ${travelFlightBookingInfo.returnDate}`;
    }

    if (travelFlightBookingInfo.deal) {
      text += `\n\nAirlines: ${travelFlightBookingInfo.deal.airlines} \nDate: ${travelFlightBookingInfo.deal.departureDate} ${travelFlightBookingInfo.deal.returnDate ? `- ${travelFlightBookingInfo.deal.returnDate}` : ""} \nPrice: $${travelFlightBookingInfo.deal.price}`;
    }

    if (travelFlightBookingInfo.notes?.length) {
      text += `\n\nNotes: ${travelFlightBookingInfo.notes}`;
    }

    return await sendMessage({
      chat_id: config.telegram.groupIds.travel,
      text,
    });
  } catch (error) {
    logger.error(error);
  }
}

async function sendTravelPackageBookingMessage(
  travelPackageBookingInfo: HydratedTravelPackageBooking
) {
  try {
    let text = `A travel package booking form has been submitted. \n\nRef: #${travelPackageBookingInfo.referenceNumber} \nName: ${travelPackageBookingInfo.firstName} ${travelPackageBookingInfo.lastName} \nContact: ${travelPackageBookingInfo.phone} \nEmail: ${travelPackageBookingInfo.email} \nAddress: ${travelPackageBookingInfo.address} \nPackage Name: ${travelPackageBookingInfo.packageName} \nduration: ${travelPackageBookingInfo.duration} \ndestinationLocation: ${travelPackageBookingInfo.destinationLocation} \nDeparture Date: ${travelPackageBookingInfo.departureDate}`;

    const adultsText = (travelPackageBookingInfo.passengers?.adults ?? []).join(
      ", "
    );
    const childrenText = (
      travelPackageBookingInfo.passengers?.children ?? []
    ).join(", ");
    const infantsText = (
      travelPackageBookingInfo.passengers?.infants ?? []
    ).join(", ");

    if (adultsText.length) {
      text += `\nAdults: ${adultsText}`;
    }
    if (childrenText.length) {
      text += `\nChildren: ${childrenText}`;
    }
    if (infantsText.length) {
      text += `\nInfants: ${infantsText}`;
    }

    if (travelPackageBookingInfo.notes?.length) {
      text += `\nNotes: ${travelPackageBookingInfo.notes}`;
    }

    return await sendMessage({
      chat_id: config.telegram.groupIds.travel,
      text,
    });
  } catch (error) {
    logger.error(error);
  }
}

async function sendTravelInquiryMessage(
  travelInquiryInfo: inquiryValidation.DispatchTravelInquiryRequest["body"]
) {
  try {
    const text = `A travel contact form has been submitted. \n\nName: ${travelInquiryInfo.firstName} ${travelInquiryInfo.lastName} \nContact: ${travelInquiryInfo.phone} \nEmail: ${travelInquiryInfo.email} \nPurpose: ${travelInquiryInfo.purpose} \nNotes: ${travelInquiryInfo.notes}`;

    return await sendMessage({
      chat_id: config.telegram.groupIds.travel,
      text,
    });
  } catch (error) {
    logger.error(error);
  }
}

async function sendConsultAppointmentBookingMessage(
  consultAppointmentBookingInfo: HydratedConsultAppointmentBooking
) {
  try {
    const text = `A consult appointment booking form has been submitted. \n\nRef: #${consultAppointmentBookingInfo.referenceNumber} \nAppointment Type: ${consultAppointmentBookingInfo.appointmentType} \nScheduled At: ${consultAppointmentBookingInfo.scheduledAt} \nName: ${consultAppointmentBookingInfo.firstName} ${consultAppointmentBookingInfo.lastName} \nContact: ${consultAppointmentBookingInfo.phone} \nEmail: ${consultAppointmentBookingInfo.email} \nAddress: ${consultAppointmentBookingInfo.address} \nService: ${consultAppointmentBookingInfo.service} \nNotes: ${consultAppointmentBookingInfo.notes}`;

    return await sendMessage({
      chat_id: config.telegram.groupIds.consult,
      text,
    });
  } catch (error) {
    logger.error(error);
  }
}

async function sendConsultInstructorBookingMessage(
  consultInstructorBookingInfo: HydratedConsultInstructorBooking
) {
  try {
    const text = `A consult instructor booking form has been submitted. \n\nRef: #${consultInstructorBookingInfo.referenceNumber} \nAppointment Type: ${consultInstructorBookingInfo.appointmentType} \nScheduled At: ${consultInstructorBookingInfo.scheduledAt} \nName: ${consultInstructorBookingInfo.firstName} ${consultInstructorBookingInfo.lastName} \nContact: ${consultInstructorBookingInfo.phone} \nEmail: ${consultInstructorBookingInfo.email} \nAddress: ${consultInstructorBookingInfo.address}  \nService: ${consultInstructorBookingInfo.service} \nDesired Score: ${consultInstructorBookingInfo.desiredScore} \nGoal: ${consultInstructorBookingInfo.goal} \nClass Mode: ${consultInstructorBookingInfo.classMode} \nNotes: ${consultInstructorBookingInfo.notes}`;

    return await sendMessage({
      chat_id: config.telegram.groupIds.consult,
      text,
    });
  } catch (error) {
    logger.error(error);
  }
}

async function sendConsultInquiryMessage(
  consultInquiryInfo: inquiryValidation.DispatchConsultInquiryRequest["body"]
) {
  try {
    const text = `A consult contact form has been submitted. \n\nName: ${consultInquiryInfo.firstName} ${consultInquiryInfo.lastName} \nContact: ${consultInquiryInfo.phone} \nEmail: ${consultInquiryInfo.email} \nPurpose: ${consultInquiryInfo.purpose} \nNotes: ${consultInquiryInfo.notes}`;

    return await sendMessage({
      chat_id: config.telegram.groupIds.consult,
      text,
    });
  } catch (error) {
    logger.error(error);
  }
}

export {
  sendTravelFlightBookingMessage,
  sendTravelPackageBookingMessage,
  sendTravelInquiryMessage,
  sendConsultAppointmentBookingMessage,
  sendConsultInstructorBookingMessage,
  sendConsultInquiryMessage,
};
