import { BookingPaymentStatusEnum } from "../lib/enums";

const bookingPaymentStatusTransitions: Record<
  BookingPaymentStatusEnum,
  BookingPaymentStatusEnum[]
> = {
  [BookingPaymentStatusEnum.PENDING]: [
    BookingPaymentStatusEnum.PENDING,
    BookingPaymentStatusEnum.NOT_REQUIRED,
    BookingPaymentStatusEnum.PAID,
    BookingPaymentStatusEnum.FAILED,
  ],
  [BookingPaymentStatusEnum.NOT_REQUIRED]: [
    BookingPaymentStatusEnum.NOT_REQUIRED,
    BookingPaymentStatusEnum.FAILED,
  ],
  [BookingPaymentStatusEnum.PAID]: [
    BookingPaymentStatusEnum.PAID,
    BookingPaymentStatusEnum.REFUNDED,
  ],
  [BookingPaymentStatusEnum.REFUNDED]: [BookingPaymentStatusEnum.REFUNDED],
  [BookingPaymentStatusEnum.FAILED]: [BookingPaymentStatusEnum.FAILED],
};

export { bookingPaymentStatusTransitions };
