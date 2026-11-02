import { EventBookingTicketStatusEnum } from "../lib/enums";

const eventBookingTicketStatusTransitions: Record<
  EventBookingTicketStatusEnum,
  EventBookingTicketStatusEnum[]
> = {
  [EventBookingTicketStatusEnum.VALID]: [
    EventBookingTicketStatusEnum.CHECKED_IN,
    EventBookingTicketStatusEnum.REFUNDED,
    EventBookingTicketStatusEnum.CANCELLED,
  ],
  [EventBookingTicketStatusEnum.CHECKED_IN]: [
    EventBookingTicketStatusEnum.CHECKED_IN,
  ],
  [EventBookingTicketStatusEnum.REFUNDED]: [
    EventBookingTicketStatusEnum.REFUNDED,
  ],
  [EventBookingTicketStatusEnum.CANCELLED]: [
    EventBookingTicketStatusEnum.CANCELLED,
  ],
};

export { eventBookingTicketStatusTransitions };
