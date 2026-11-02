import httpStatus from "http-status";
import { Request, Response } from "express";
import { catchAsync } from "../utils/catchAsync";
import * as organizerRequestService from "../services/organizerRequest.service";
import { OrganizerRequestStatusEnum } from "../lib/enums/organizerRequestStatus.enum";

export const submitRequest = catchAsync(async (req: Request, res: Response) => {
  const {
    firstName,
    lastName,
    email,
    phone,
    organizationName,
    organizationType,
    eventsDescription,
    eventsPerYear,
    website,
    additionalInfo,
  } = req.body;

  const request = await organizerRequestService.createRequest({
    firstName,
    lastName,
    email,
    phone,
    organizationName,
    organizationType,
    eventsDescription,
    eventsPerYear,
    website,
    additionalInfo,
  });

  res.status(httpStatus.CREATED).json({
    success: true,
    data: request,
    message: "Application submitted successfully",
  });
});

export const getRequests = catchAsync(async (req: Request, res: Response) => {
  const { page = 1, limit = 10, status, search } = req.query;

  const result = await organizerRequestService.getRequests({
    page: parseInt(page as string),
    limit: parseInt(limit as string),
    status: status as OrganizerRequestStatusEnum | undefined,
    search: search as string | undefined,
  });

  res.status(httpStatus.OK).json(result);
});

export const getRequest = catchAsync(async (req: Request, res: Response) => {
  const { requestId } = req.params;
  const request = await organizerRequestService.getRequestById(requestId as string);
  if (!request) {
    res.status(httpStatus.NOT_FOUND).json({ success: false, message: "Organiser request not found" });
    return;
  }
  res.status(httpStatus.OK).json({ success: true, data: request });
});

export const approveRequest = catchAsync(async (req: Request, res: Response) => {
  const { requestId } = req.params;
  const result = await organizerRequestService.approveRequest(requestId as string);

  res.status(httpStatus.OK).json({
    success: true,
    data: result.request,
    message: result.userUpdated
      ? "Request approved and user upgraded to Organiser"
      : "Request approved",
  });
});

export const deleteRequest = catchAsync(async (req: Request, res: Response) => {
  const { requestId } = req.params;
  await organizerRequestService.deleteOrganizerRequestById(requestId as string);
  res.status(httpStatus.NO_CONTENT).json({ success: true, message: "Request deleted" });
});

export const rejectRequest = catchAsync(async (req: Request, res: Response) => {
  const { requestId } = req.params;
  const { rejectionReason } = req.body;
  const request = await organizerRequestService.rejectRequest(requestId as string, rejectionReason as string);

  res.status(httpStatus.OK).json({
    success: true,
    data: request,
    message: "Request rejected",
  });
});
