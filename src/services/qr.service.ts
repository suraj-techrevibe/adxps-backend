import QRCode, { type QRCodeToDataURLOptions } from "qrcode";

import * as cloudinaryService from "./cloudinary.service";

async function getQrBase64(content: string) {
  const opts: QRCodeToDataURLOptions = {
    errorCorrectionLevel: "H",
    type: "image/png",
    margin: 1,
    color: {
      dark: "#000000",
      light: "#ffffff",
    },
  };
  const base64Image = await QRCode.toDataURL(content, opts);
  return base64Image;
}

async function getQrUrlFromCloud(content: string) {
  const base64Image = await getQrBase64(content);

  const url = await cloudinaryService.uploadBase64Image(base64Image, content);
  return url.secure_url;
}

export { getQrBase64, getQrUrlFromCloud };
