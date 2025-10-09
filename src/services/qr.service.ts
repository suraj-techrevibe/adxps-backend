import QRCode, { type QRCodeToDataURLOptions } from "qrcode";

async function getQrUrl(content: string) {
  const opts: QRCodeToDataURLOptions = {
    errorCorrectionLevel: "H",
    type: "image/png",
    margin: 1,
    color: {
      dark: "#000000",
      light: "#ffffff",
    },
  };
  const qrDataUrl = await QRCode.toDataURL(content, opts);
  return qrDataUrl;
}

// async function getEventTicketQrUrl(ticketId: string, expiredAt: string | Date) {
//   const token = tokenService.generateToken(
//     ticketId,
//     expiredAt,
//     config.jwt.secrets.eventTicket
//   );

//   return await getQrUrl(token);
// }

export { getQrUrl };
