import { logger } from "../../../utils/logger";

interface ExportBookingsPayload {
  eventId: string;
  format: "csv" | "pdf";
}

export async function exportEventBookings(
  _payload: ExportBookingsPayload
): Promise<void> {
  logger.info("Event bookings export job started");
}
