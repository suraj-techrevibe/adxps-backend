import path from "path";
import { readFileSync } from "fs";
import puppeteer from "puppeteer";
import httpStatus from "http-status";
import { formatInTimeZone } from "date-fns-tz";

import { logger } from "../utils/logger";
import * as qrService from "./qr.service";
import Handlebars from "../utils/handlebars";
import { ApiError } from "../utils/apiError";
// import { EventBookingTicketWithQr } from "../lib/types";
import { HydratedEvent, HydratedEventBooking } from "../models";

// using pdfkit
// async function generateEventBookingPdf(tickets: string[]): Promise<Buffer> {
//   const doc = new PDFDocument({ size: "A4" });
//   const chunks: Buffer[] = [];

//   doc.on("data", (chunk) => chunks.push(chunk));
//   doc.on("end", () => {});

//   for (let i = 0; i < tickets.length; i++) {
//     if (i === 5) doc.addPage();

//     const qrDataUrl = await qrService.getQrUrl(tickets[i]);
//     const qrBase64 = qrDataUrl.split(",")[1];
//     const qrBuffer = Buffer.from(qrBase64, "base64");

//     doc.image(qrBuffer);
//   }

//   doc.end();

//   return new Promise((resolve) => {
//     doc.on("end", () => {
//       resolve(Buffer.concat(chunks));
//     });
//   });
// }

// using jspdf
// async function generateEventBookingPdf() {
//   const source = readFileSync(
//     path.join(
//       __dirname,
//       "../templates/eventBookingConfirmationPdf.template.html"
//     ),
//     "utf-8"
//   );

//   const template = Handlebars.compile(source);
//   const htmlTemplate = template(
//     {},
//     {
//       allowProtoPropertiesByDefault: true,
//     }
//   );

//   const doc = new jsPdf();
//   doc.text(htmlTemplate, 10, 10);

//   const docBuffer = doc.output("arraybuffer");
//   return Buffer.from(docBuffer);
// }

// using puppeteer
async function getPdfFromHtml(htmlContent: string) {
  const browser = await puppeteer.launch({ headless: true });

  try {
    const page = await browser.newPage();
    await page.setContent(htmlContent, { waitUntil: "networkidle0" });

    // Width: 794px, Height: 1123px, Aspect ratio: 1/1.414
    const pdfBuffer = await page.pdf({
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
    });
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
