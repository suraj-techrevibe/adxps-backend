import { IBookingPayment } from "../lib/types";
import { BookingPaymentStatusEnum } from "../lib/enums";
import { bookingPaymentStatusTransitions } from "../constants/bookingPaymentStatusTransitions";

async function resolveBookingPaymentPayload(
  currentPayment: IBookingPayment,
  payload: {
    status?: BookingPaymentStatusEnum | undefined;
    amount?: number | null | undefined;
    currency?: string | null | undefined;
  }
) {
  const resolvedPayload: Record<string, any> = {};

  if (payload.amount !== undefined) {
    resolvedPayload["payment.amount"] = payload.amount;
  }

  if (payload.currency !== undefined) {
    resolvedPayload["payment.currency"] = payload.currency;
  }

  if (payload.status !== undefined) {
    const allowedStatuses =
      bookingPaymentStatusTransitions[currentPayment.status];

    if (!allowedStatuses.includes(payload.status)) {
      throw new Error(
        `Invalid payment status transition: ${currentPayment.status} → ${payload.status}`
      );
    }

    resolvedPayload["payment.status"] = payload.status;

    if (currentPayment.status !== payload.status) {
      if (payload.status === BookingPaymentStatusEnum.PAID) {
        resolvedPayload["payment.paidAt"] = new Date();
      }

      if (payload.status === BookingPaymentStatusEnum.REFUNDED) {
        resolvedPayload["payment.refundedAt"] = new Date();
      }
    }
  }

  return resolvedPayload;
}

export { resolveBookingPaymentPayload };
