import { logger } from "../../../utils/logger";

interface UploadToCloudinaryPayload {
  filePath: string;
  folder?: string;
  publicId?: string;
  resourceType?: "image" | "video" | "raw" | "auto";
}

export async function uploadToCloudinary(
  _payload: UploadToCloudinaryPayload
): Promise<string | null> {
  logger.info("Cloudinary upload job started");
  return null;
}
