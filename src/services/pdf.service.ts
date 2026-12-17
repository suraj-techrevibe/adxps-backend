// import path from "path";
// import { readFileSync } from "fs";
// import { formatInTimeZone } from "date-fns-tz";

// import * as qrService from "./qr.service";
// import Handlebars from "../utils/handlebars";
// import { HydratedEvent, HydratedEventBooking } from "../models";

// async function getPdfFromHtml(
//   htmlContent: string
// ): Promise<Buffer<ArrayBufferLike>> {
//   const pdfOptions: htmlPdf.CreateOptions = {
//     format: "A4",
//     width: "794px",
//     height: "1123px",
//     orientation: "portrait",
//   };

//   return new Promise(function (resolve, reject) {
//     htmlPdf.create(htmlContent, pdfOptions).toBuffer(function (error, buffer) {
//       if (error) reject(error);
//       resolve(buffer);
//     });
//   });
// }

// function getEventBookingHtmlTemplate(context: Record<string, unknown>) {
//   const source = readFileSync(
//     path.join(
//       __dirname,
//       "../templates/eventBookingConfirmationPdf.template.html"
//     ),
//     "utf-8"
//   );

//   const template = Handlebars.compile(source);
//   return template(context, {
//     allowProtoPropertiesByDefault: true,
//   });
// }

// async function generateEventBookingPdf(
//   eventDoc: HydratedEvent,
//   eventBookingDoc: HydratedEventBooking
// ) {
//   const tickets = await Promise.all(
//     eventBookingDoc.tickets.map(async (ticket, index) => {
//       const qrUrl = await qrService.getQrBase64(ticket.id);

//       return {
//         variant: ticket.variant,
//         price: ticket.price,
//         qrUrl,
//         paddingTop: index !== 0 && index % 4 === 0 ? "74px" : "24px",
//       };
//     })
//   );

//   const htmlContent = getEventBookingHtmlTemplate({
//     eventTitle: eventDoc.title,
//     eventOrganizer: eventDoc.organizer.name,
//     eventDate: formatInTimeZone(
//       eventDoc.schedule.occurrences[0].start,
//       eventDoc.schedule.timezone,
//       "dd MMM yyyy, hh:mm aa"
//     ),
//     eventVenue: eventDoc.venue.name,
//     eventCover: eventDoc.cover,
//     currency: eventBookingDoc.currency,
//     tickets,
//   });

//   return await getPdfFromHtml(htmlContent);
// }

// export { generateEventBookingPdf };
