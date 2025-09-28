import jwt from "jsonwebtoken";
import { getUnixTime } from "date-fns";
import QRCode, { type QRCodeToDataURLOptions } from "qrcode";

import { config } from "../constants/config";

async function getQrUrl(content: string) {
  const opts: QRCodeToDataURLOptions = {
    errorCorrectionLevel: "H",
    type: "image/png",
    margin: 1,
    color: {
      dark: "#000000",
      light: "#f5f0d9",
    },
  };
  const qrDataUrl = await QRCode.toDataURL(content, opts);
  return qrDataUrl;
}

async function getEventTicketQrUrl(ticketId: string, expiredAt: string | Date) {
  const tokenPayload = {
    sub: ticketId,
    iat: getUnixTime(new Date()),
    exp: getUnixTime(expiredAt),
  };
  const token = jwt.sign(tokenPayload, config.jwt.secrets.eventTicket);
  return await getQrUrl(token);
}

export { getQrUrl, getEventTicketQrUrl };
