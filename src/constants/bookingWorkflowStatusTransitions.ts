import { BookingWorkflowStatusEnum } from "../lib/enums";

const bookingWorkflowStatusTransitions: Record<
  BookingWorkflowStatusEnum,
  BookingWorkflowStatusEnum[]
> = {
  [BookingWorkflowStatusEnum.SUBMITTED]: [
    BookingWorkflowStatusEnum.SUBMITTED,
    BookingWorkflowStatusEnum.IN_PROGRESS,
    BookingWorkflowStatusEnum.ON_HOLD,
    BookingWorkflowStatusEnum.COMPLETED,
    BookingWorkflowStatusEnum.CANCELLED,
  ],
  [BookingWorkflowStatusEnum.IN_PROGRESS]: [
    BookingWorkflowStatusEnum.IN_PROGRESS,
    BookingWorkflowStatusEnum.ON_HOLD,
    BookingWorkflowStatusEnum.COMPLETED,
    BookingWorkflowStatusEnum.CANCELLED,
  ],
  [BookingWorkflowStatusEnum.ON_HOLD]: [
    BookingWorkflowStatusEnum.IN_PROGRESS,
    BookingWorkflowStatusEnum.ON_HOLD,
    BookingWorkflowStatusEnum.COMPLETED,
    BookingWorkflowStatusEnum.CANCELLED,
  ],
  [BookingWorkflowStatusEnum.COMPLETED]: [
    BookingWorkflowStatusEnum.COMPLETED,
    BookingWorkflowStatusEnum.CANCELLED,
  ],
  [BookingWorkflowStatusEnum.CANCELLED]: [BookingWorkflowStatusEnum.CANCELLED],
};

export { bookingWorkflowStatusTransitions };
