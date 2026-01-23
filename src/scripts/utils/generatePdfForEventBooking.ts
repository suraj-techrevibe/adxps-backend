// import fs from "fs";
// import path from "path";

// import * as pdfService from "../../services/pdf.service";

// // max-width: 992px;

// const eventDoc = {
//   slug: "gold-coast-health-and-wellness-expo-2025-17585577356004999",
//   title: "Gold Coast Health & Wellness Expo 2025",
//   // title: "Gold Coast Health Expo 2025",
//   description:
//     '<p class="text-node"><span style="color:var(--mt-accent-gray)">Sed sit amet mi tellus. Sed vel rutrum ligula. Vestibulum ac purus est. Sed tincidunt elit id lectus scelerisque commodo. Maecenas felis turpis, cursus ut laoreet id, lobortis eget nunc. Vestibulum ante ipsum primis in faucibus orci luctus et ultrices posuere cubilia curae; Praesent vel volutpat lorem. Curabitur vitae nulla vel nisi hendrerit porttitor in sit amet libero.</span></p><p class="text-node"><span style="color:var(--mt-accent-gray)">Mauris a maximus magna. Nulla sollicitudin mi at venenatis vulputate. Aliquam non ipsum quis ipsum fringilla volutpat vel eget felis. Duis rhoncus nec tortor ac efficitur. Sed eu cursus est. Nunc varius venenatis vulputate. Maecenas hendrerit lectus non convallis porta. Suspendisse id faucibus nunc.</span></p>',
//   categories: ["Health"],
//   cover:
//     "https://res.cloudinary.com/dhq62j2x0/image/upload/v1757251348/qur7xzgnqbjhtivoslbj.jpg",
//   venue: {
//     name: "Gold Coast Convention & Exhibition Centre",
//     // name: "Gold Coast Exhibition Centre",
//     streetAddress: "Broadbeach Blvd",
//     city: "Gold Coast",
//     state: "Brisbane",
//     country: "Australia",
//     postalCode: "12345",
//     coordinates: {
//       lat: -28.002,
//       lng: 153.429,
//     },
//   },
//   schedule: {
//     timezone: "Australia/Brisbane",
//     occurrences: [
//       {
//         start: "2025-10-15T01:00:00.000Z",
//         end: "2025-10-15T10:00:00.000Z",
//         entry: "2025-10-15T00:00:00.000Z",
//       },
//     ],
//   },
//   isFree: false,
//   currency: "AUD",
//   tickets: [
//     {
//       variant: "General",
//       price: 20,
//       total: 500,
//       bookingFee: 1.5,
//       sold: 6,
//     },
//     {
//       variant: "VIP",
//       price: 60,
//       total: 100,
//       bookingFee: 4.5,
//       sold: 7,
//     },
//   ],
//   organizer: {
//     name: "GC Wellness Org",
//     email: "info@gcwellness.org",
//   },
//   refundPolicy: {
//     deadline: "2025-10-09T14:00:00.000Z",
//     description:
//       '<p class="text-node"><span style="color:var(--mt-accent-gray)">Full refund if canceled within 5 days of purchase.</span></p>',
//   },
//   minimumAge: 12,
//   isTransferable: true,
//   tags: ["health", "wellness", "fitness"],
//   isExternalEvent: false,
//   redirectLink: null,
//   isFeatured: true,
//   status: "PUBLISHED",
//   guests: [
//     {
//       name: "Mich Ley",
//       title: "Celebrity",
//     },
//   ],
//   createdAt: "2025-09-22T16:15:35.599Z",
//   updatedAt: "2025-09-23T11:13:51.963Z",
//   hightlightText: "25% Off",
//   _id: "68d1762701f6b43869279042",
// };

// const eventBookingDoc = {
//   referenceNumber: "620833",
//   eventId: "68d1762701f6b43869279042",
//   customer: {
//     name: "Ram Bahadur",
//     email: "rambdr@gmail.com",
//     phone: "+9779805725648",
//   },
//   currency: "AUD",
//   totalAmount: 400,
//   totalBookingFee: 0,
//   tickets: [
//     {
//       id: "TKT_44859b8c43dc4b9fb63c9f5f6af6069d",
//       variant: "General",
//       price: 20,
//       status: "VALID",
//     },
//     {
//       id: "TKT_33c00952f9dd4891b391b017c4a76950",
//       variant: "General",
//       price: 20,
//       status: "VALID",
//     },
//     {
//       id: "TKT_51b9111785c241d5a1271336e24fd074",
//       variant: "General",
//       price: 20,
//       status: "VALID",
//     },
//     {
//       id: "TKT_1a16cc5cf02146b89d6a1b27cd7c802a",
//       variant: "General",
//       price: 20,
//       status: "VALID",
//     },
//     {
//       id: "TKT_1d9152dd060e47bca9cc3ab3a3cd3180",
//       variant: "General",
//       price: 20,
//       status: "VALID",
//     },
//     {
//       id: "TKT_191bbb3fbec940cc836a2efa4f83fbde",
//       variant: "VIP",
//       price: 60,
//       status: "VALID",
//     },
//     {
//       id: "TKT_0c0f3f9fd46c485ea09bb451a02bf4ca",
//       variant: "VIP",
//       price: 60,
//       status: "VALID",
//     },
//     {
//       id: "TKT_3f56942d19c744abaaf55043e73fd9fd",
//       variant: "VIP",
//       price: 60,
//       status: "VALID",
//     },
//     {
//       id: "TKT_99b0d6f5bd1e4427822c6fe5ee8fcedf",
//       variant: "VIP",
//       price: 60,
//       status: "VALID",
//     },
//     {
//       id: "TKT_6553ff71a2f44a01af3d769ca44907c4",
//       variant: "VIP",
//       price: 60,
//       status: "VALID",
//     },
//   ],
//   payment: {
//     method: "FREE",
//     status: "PENDING",
//   },
//   sessionId: null,
//   paymentIntentId: null,
//   expiredAt: "2025-10-15T18:00:00.000Z",
//   userId: "688c7dd57fc11e321cc48ec2",
//   isAdminBooking: false,
//   createdAt: "2025-09-22T16:16:11.665Z",
//   updatedAt: "2025-09-22T16:16:11.665Z",
//   id: "68d1764b01f6b4386927904e",
// };

// async function generatePdfForEventBooking() {
//   try {
//     const pdfBuffer = await pdfService.generateEventBookingPdf(
//       eventDoc as any,
//       eventBookingDoc as any
//     );
//     const currentTime = new Date().getTime();
//     const dir = path.join(__dirname, "..", "..", "..", "temp");
//     fs.mkdirSync(path.dirname(dir), { recursive: true });
//     const filePath = path.join(dir, `EVTBK_${currentTime}.pdf`);
//     fs.writeFileSync(filePath, pdfBuffer);
//     console.log(`Save event booking confirmation as ${currentTime}.pdf`);
//   } catch (error) {
//     console.log(error);
//   }
// }

// export { generatePdfForEventBooking };
