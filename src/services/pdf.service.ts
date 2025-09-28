import path from "path";
import { readFileSync } from "fs";
import httpStatus from "http-status";
import { formatInTimeZone } from "date-fns-tz";
import puppeteer, { LaunchOptions, PDFOptions } from "puppeteer";

import { logger } from "../utils/logger";
import * as qrService from "./qr.service";
import Handlebars from "../utils/handlebars";
import { ApiError } from "../utils/apiError";
import { HydratedEvent, HydratedEventBooking } from "../models";

async function getPdfFromHtml(htmlContent: string) {
  const launchOptions: LaunchOptions = {
    headless: true,
    args: [
      "--no-sandbox",
      "--disable-setuid-sandbox",
      "--disable-dev-shm-usage",
    ],
  };
  const browser = await puppeteer.launch(launchOptions);

  try {
    const page = await browser.newPage();
    await page.setContent(htmlContent, { waitUntil: "networkidle0" });

    // Width: 794px, Height: 1123px, Aspect ratio: 1/1.414
    const pdfOptions: PDFOptions = {
      format: "A4",
      printBackground: true,
      scale: 1,
      width: "794px",
      height: "1123px",
      margin: {
        top: "24px",
        bottom: "24px",
        left: "24px",
        right: "24px",
      },
    };
    const pdfBuffer = await page.pdf(pdfOptions);
    return Buffer.from(pdfBuffer);
  } catch (error) {
    logger.error("Failed to generate pdf from puppeteer");
    throw new ApiError(
      httpStatus.INTERNAL_SERVER_ERROR,
      "Failed to generate pdf from puppeteer"
    );
  } finally {
    await browser.close();
  }
}

function getEventBookingHtmlTemplate(context: Record<string, any>) {
  const source = readFileSync(
    path.join(
      __dirname,
      "../templates/eventBookingConfirmationPdf.template.html"
    ),
    "utf-8"
  );

  const template = Handlebars.compile(source);
  return template(context, {
    allowProtoPropertiesByDefault: true,
  });
}

async function generateEventBookingPdf(
  eventDoc: HydratedEvent,
  eventBookingDoc: HydratedEventBooking
) {
  const tickets = await Promise.all(
    eventBookingDoc.tickets.map(async (ticket) => {
      const qrUrl = await qrService.getQrUrl(ticket.id);

      return {
        variant: ticket.variant,
        price: ticket.price,
        qrUrl,
      };
    })
  );

  const htmlContent = getEventBookingHtmlTemplate({
    eventTitle: eventDoc.title,
    eventOrganizer: eventDoc.organizer.name,
    eventDate: formatInTimeZone(
      eventDoc.schedule.occurrences[0].start,
      eventDoc.schedule.timezone,
      "dd MMM yyyy, hh:mm aa"
    ),
    eventVenue: eventDoc.venue.name,
    eventCover: eventDoc.cover,
    currency: eventBookingDoc.currency,
    tickets,
  });

  return await getPdfFromHtml(htmlContent);
}

export { generateEventBookingPdf };
