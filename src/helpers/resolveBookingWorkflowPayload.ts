import { IBookingWorkflow } from "../lib/types";
import { BookingWorkflowStatusEnum } from "../lib/enums";
import { bookingWorkflowStatusTransitions } from "../constants/bookingWorkflowStatusTransitions";

async function resolveBookingWorkflowPayload(
  currentWorkflow: IBookingWorkflow,
  payload: {
    status?: BookingWorkflowStatusEnum | undefined;
    adminNotes?: string | null | undefined;
  },
  onCompleted?: () => Promise<void>,
  onCancelled?: () => Promise<void>
) {
  const resolvedPayload: Record<string, any> = {};

  if (payload.adminNotes !== undefined) {
    resolvedPayload["workflow.adminNotes"] = payload.adminNotes;
  }

  if (payload.status !== undefined) {
    const allowedStatuses =
      bookingWorkflowStatusTransitions[currentWorkflow.status];

    if (!allowedStatuses.includes(payload.status)) {
      throw new Error(
        `Invalid workflow status transition: ${currentWorkflow.status} → ${payload.status}`
      );
    }

    resolvedPayload["workflow.status"] = payload.status;

    if (currentWorkflow.status !== payload.status) {
      if (payload.status === BookingWorkflowStatusEnum.COMPLETED) {
        if (onCompleted) await onCompleted();

        resolvedPayload["workflow.completedAt"] = new Date();
        resolvedPayload["workflow.cancelledAt"] = null;
      }

      if (payload.status === BookingWorkflowStatusEnum.CANCELLED) {
        if (onCancelled) await onCancelled();

        resolvedPayload["workflow.cancelledAt"] = new Date();
        resolvedPayload["workflow.completedAt"] = null;
      }
    }
  }

  return resolvedPayload;
}

export { resolveBookingWorkflowPayload };
