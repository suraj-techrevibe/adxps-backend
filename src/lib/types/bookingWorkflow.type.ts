import { BookingWorkflowStatusEnum } from "../enums";

export interface IBookingWorkflow {
  status: BookingWorkflowStatusEnum;
  completedAt: Date | null;
  cancelledAt: Date | null;
  adminNotes: string | null;
}
