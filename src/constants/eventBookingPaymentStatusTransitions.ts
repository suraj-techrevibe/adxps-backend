import { EventBookingPaymentStatusEnum } from "../lib/enums";

const eventBookingPaymentStatusTransitions: Record<
  EventBookingPaymentStatusEnum,
  EventBookingPaymentStatusEnum[]
> = {
  [EventBookingPaymentStatusEnum.PENDING]: [
    EventBookingPaymentStatusEnum.PENDING,
    EventBookingPaymentStatusEnum.PAID,
    EventBookingPaymentStatusEnum.FAILED,
  ],
  [EventBookingPaymentStatusEnum.PAID]: [
    EventBookingPaymentStatusEnum.PAID,
    EventBookingPaymentStatusEnum.FAILED,
    EventBookingPaymentStatusEnum.REFUNDED,
  ],
  [EventBookingPaymentStatusEnum.FAILED]: [
    EventBookingPaymentStatusEnum.FAILED,
  ],
  [EventBookingPaymentStatusEnum.REFUNDED]: [
    EventBookingPaymentStatusEnum.REFUNDED,
  ],
};

export { eventBookingPaymentStatusTransitions };
