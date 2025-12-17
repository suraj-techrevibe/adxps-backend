import { BookingPaymentStatusEnum } from "../enums";

export interface IBookingPayment {
  status: BookingPaymentStatusEnum;
  amount: number | null;
  currency: string | null;
  paidAt: Date | null;
  refundedAt: Date | null;
}
