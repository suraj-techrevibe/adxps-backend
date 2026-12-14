import { formatInTimeZone } from "date-fns-tz";

import { HydratedEvent, HydratedEventBooking } from "../../models";
import { logger } from "../../utils/logger";
import * as qrService from "../qr.service";
import { config } from "../../constants/config";
import { EmailTypeEnum, TokenEnum } from "../../lib/enums";
import { getCurrencySymbol } from "../../helpers/getCurrencySymbol";
import { getTzAbbreviation } from "../../helpers/getTzAbbreviation";
import { generateToken } from "../token.service";
import { getEmailTemplate, sendEmail } from "./emailSender.service";

async function sendEventBookingConfirmationEmail(
  eventDoc: HydratedEvent,
  eventBookingDoc: HydratedEventBooking
) {
  try {
    const subject = `✅ Event Booking Confirmed – Ref #${eventBookingDoc.referenceNumber}`;

    const tickets = await Promise.all(
      eventBookingDoc.tickets.map(async (ticket) => {
        const qrUrl = await qrService.getQrUrlFromCloud(ticket.id);

        return {
          variant: ticket.variant,
          price:
            ticket.price === 0
              ? "Free"
              : `${eventBookingDoc.currency ? getCurrencySymbol(eventBookingDoc.currency) : ""}${ticket.price}`,
          qrUrl,
        };
      })
    );

    const ticketToken = generateToken(eventBookingDoc.id, TokenEnum.TICKET_VIEW, new Date(Date.now() + 1000 * 60 * 60 * 24 * 30), config.jwt.secrets.eventTicket);
    const ticketUrl = `${config.clientDomains.event.replace(/\/+$/, "")}/tickets/${encodeURIComponent(ticketToken)}`;

    const html = getEmailTemplate(EmailTypeEnum.EVENT_BOOKING_CONFIRMATION, {
      referenceNumber: eventBookingDoc.referenceNumber,
      eventName: eventDoc.title,
      eventStartDate: `${formatInTimeZone(
        eventDoc.schedule.occurrences[0]?.start,
        eventDoc.schedule.timezone,
        "EEE, dd MMM yyyy, hh:mm aa"
      )} (${getTzAbbreviation(eventDoc.schedule.timezone)})`,
      eventVenue: eventDoc.venue.name,
      tickets,
      paymentMethod: eventBookingDoc.payment.method,
      totalAmount:
        eventBookingDoc.totalAmount === 0
          ? "0"
          : `${eventBookingDoc.currency ? getCurrencySymbol(eventBookingDoc.currency) : ""}${eventBookingDoc.totalAmount}`,
      totalBookingFee:
        eventBookingDoc.totalBookingFee === 0
          ? "0"
          : `${eventBookingDoc.currency ? getCurrencySymbol(eventBookingDoc.currency) : ""}${eventBookingDoc.totalBookingFee}`,
      customMessage: undefined,
      ticketUrl,
    });

    await sendEmail("events", eventBookingDoc.customer.email, subject, html);
  } catch (error: unknown) {
    logger.error(error);
  }
}

async function sendEventGuestInvitationEmail(
  eventDoc: HydratedEvent,
  eventBookingDoc: HydratedEventBooking
) {
  try {
    const subject = `🎉 You're Invited to ${eventDoc.title}`;

    const tickets = await Promise.all(
      eventBookingDoc.tickets.map(async (ticket) => {
        const qrUrl = await qrService.getQrUrlFromCloud(ticket.id);

        return {
          variant: ticket.variant,
          price: "Free",
          qrUrl,
        };
      })
    );

    const ticketToken = generateToken(eventBookingDoc.id, TokenEnum.TICKET_VIEW, new Date(Date.now() + 1000 * 60 * 60 * 24 * 30), config.jwt.secrets.eventTicket);
    const ticketUrl = `${config.clientDomains.event.replace(/\/+$/, "")}/tickets/${encodeURIComponent(ticketToken)}`;

    const html = getEmailTemplate(EmailTypeEnum.EVENT_GUEST_INVITATION, {
      referenceNumber: eventBookingDoc.referenceNumber,
      eventName: eventDoc.title,
      eventStartDate: `${formatInTimeZone(
        eventDoc.schedule.occurrences[0]?.start,
        eventDoc.schedule.timezone,
        "EEE, dd MMM yyyy, hh:mm aa"
      )} (${getTzAbbreviation(eventDoc.schedule.timezone)})`,
      eventVenue: eventDoc.venue.name,
      tickets,
      ticketUrl,
    });

    await sendEmail("events", eventBookingDoc.customer.email, subject, html);
  } catch (error: unknown) {
    logger.error(error);
  }
}


interface EventContactMessageEmailPayload {
  email: string;
  firstName: string;
  lastName: string;
  phone?: string | null;
  helpType?: string | null;
  message: string;
  referenceNumber: string;
}

async function sendEventContactMessageConfirmationEmail(
  contactMessage: EventContactMessageEmailPayload
) {
  try {
    const to = contactMessage.email;
    const subject = `Thank you for your event inquiry - Reference #${contactMessage.referenceNumber}`;

    const html = getEmailTemplate(
      EmailTypeEnum.EVENT_CONTACT_MESSAGE_CONFIRMATION,
      {
        firstName: contactMessage.firstName,
        email: contactMessage.email,
        phone: contactMessage.phone,
        helpType: contactMessage.helpType || 'Event Inquiry',
        referenceNumber: contactMessage.referenceNumber,
      }
    );

    await sendEmail("events", to, subject, html);
  } catch (error: unknown) {
    logger.error('Failed to send event contact message confirmation email', error);
  }
}

async function sendEventContactMessageAdminNotificationEmail(
  contactMessage: EventContactMessageEmailPayload
) {
  try {
    const to = config.emails.inquiry.to;
    const subject = `Event Contact - ${contactMessage.firstName} ${contactMessage.lastName}`;

    const html = getEmailTemplate(
      EmailTypeEnum.GENERAL_INQUIRY_EMAIL,
      {
        firstName: contactMessage.firstName,
        lastName: contactMessage.lastName,
        email: contactMessage.email,
        phone: contactMessage.phone,
        purpose: contactMessage.helpType || 'Event Inquiry',
        notes: contactMessage.message,
      }
    );

    await sendEmail("support", to, subject, html);
  } catch (error: unknown) {
    logger.error('Failed to send event contact message admin notification email', error);
  }
}


export {
  sendEventBookingConfirmationEmail,
  sendEventGuestInvitationEmail,
  sendEventContactMessageConfirmationEmail,
  sendEventContactMessageAdminNotificationEmail,
};
