import httpStatus from "http-status";
import { customAlphabet } from "nanoid";
import { organizerRequestModel } from "../models/organizerRequest.model";
import { OrganizerRequestStatusEnum } from "../lib/enums/organizerRequestStatus.enum";
import { UserRoleEnum } from "../lib/enums/userRole.enum";
import { userModel } from "../models";
import { ApiError } from "../utils/apiError";
import * as otpService from "./otp.service";
import * as emailService from "./email.service";
import { config } from "../constants/config";

const generatePlaceholderPassword = customAlphabet(
  "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789",
  20
);

interface CreateOrganizerRequestData {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  organizationName: string;
  organizationType: string;
  eventsDescription: string;
  eventsPerYear: string;
  website?: string;
  additionalInfo?: string;
}

interface GetOrganizerRequestsOptions {
  page?: number;
  limit?: number;
  status?: OrganizerRequestStatusEnum;
  search?: string;
}

async function createRequest(data: CreateOrganizerRequestData) {
  const request = await organizerRequestModel.create(data);

  const fullName = `${data.firstName} ${data.lastName}`;
  await emailService.sendOrganizerRequestSubmissionEmail({
    name: fullName,
    email: data.email,
  });

  return request;
}

async function getRequests(options: GetOrganizerRequestsOptions) {
  const { page = 1, limit = 10, status, search } = options;
  const filter: any = {};
  if (status) filter.status = status;
  if (search) {
    const regex = new RegExp(search, "i");
    filter.$or = [
      { firstName: regex },
      { lastName: regex },
      { email: regex },
      { organizationName: regex },
    ];
  }
  filter.isDeleted = { $ne: true };
  return await organizerRequestModel.paginate(filter, {
    page,
    limit,
    sortBy: "createdAt:desc",
  });
}

async function getRequestById(id: string) {
  return await organizerRequestModel.findById(id);
}

async function getPendingOrApprovedRequestByEmail(email: string) {
  return await organizerRequestModel.findOne({
    email,
    status: { $in: [OrganizerRequestStatusEnum.PENDING, OrganizerRequestStatusEnum.APPROVED] },
  });
}

async function approveRequest(id: string) {
  const request = await getRequestById(id);
  if (!request) throw new ApiError(httpStatus.NOT_FOUND, "Organiser request not found");
  if (request.status !== OrganizerRequestStatusEnum.PENDING) {
    throw new ApiError(httpStatus.BAD_REQUEST, "Request has already been processed");
  }

  request.status = OrganizerRequestStatusEnum.APPROVED;
  await request.save();

  const user = await userModel.findOne({ email: request.email, isDeleted: { $ne: true } });

  if (user) {
    user.role = UserRoleEnum.ORGANISER;
    await user.save();
    return { request, userUpdated: true, userCreated: false };
  }

  // No account — create one (unverified) and send a set-password link
  const fullName = `${request.firstName} ${request.lastName}`;
  const newUser = await userModel.create({
    name: fullName,
    email: request.email,
    phone: request.phone,
    password: generatePlaceholderPassword(),
    role: UserRoleEnum.ORGANISER,
    isEmailVerified: false,
  });

  const otpDoc = await otpService.generateResetPasswordOtp(newUser.id);
  const setPasswordUrl = `${config.clientDomains.auth}/set-password?email=${encodeURIComponent(request.email)}&code=${otpDoc.code}`;

  await emailService.sendOrganizerAccountCreationEmail({
    name: fullName,
    email: request.email,
    setPasswordUrl,
  });

  return { request, userUpdated: false, userCreated: true };
}

async function rejectRequest(id: string, rejectionReason: string) {
  const request = await getRequestById(id);
  if (!request) throw new ApiError(httpStatus.NOT_FOUND, "Organiser request not found");
  if (request.status !== OrganizerRequestStatusEnum.PENDING) {
    throw new ApiError(httpStatus.BAD_REQUEST, "Request has already been processed");
  }

  request.status = OrganizerRequestStatusEnum.REJECTED;
  request.rejectionReason = rejectionReason;
  await request.save();

  const fullName = `${request.firstName} ${request.lastName}`;
  await emailService.sendOrganizerRequestRejectionEmail({
    name: fullName,
    email: request.email,
    rejectionReason,
  });

  return request;
}

async function deleteOrganizerRequestById(id: string) {
  const doc = await getRequestById(id);
  if (!doc) {
    throw new ApiError(httpStatus.NOT_FOUND, "Not found");
  }
  doc.isDeleted = true;
  doc.deletedAt = new Date();
  await doc.save();
  return doc;
}

export { createRequest, getRequests, getRequestById, getPendingOrApprovedRequestByEmail, approveRequest, rejectRequest, deleteOrganizerRequestById };
