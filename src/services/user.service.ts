import mongoose from "mongoose";
import httpStatus from "http-status";
import { customAlphabet } from "nanoid";
import slugify from "slugify";

import {
  roleModel,
  userModel,
  eventBookingModel,
  travelFlightBookingModel,
  travelPackageBookingModel,
  consultAppointmentBookingModel,
  consultInstructorBookingModel,
  taxFilingModel,
  taxExpertBookingModel,
  loanInquiryModel,
} from "../models";
import { ApiError } from "../utils/apiError";
import { logger } from "../utils/logger";
import { authValidation } from "../validations";
import { UpdateUserPayload } from "../lib/types";
import { UserRoleEnum } from "../lib/enums/userRole.enum";
import { AgentStatusEnum } from "../lib/enums/agentStatus.enum";
import { OtpEnum } from "../lib/enums/otp.enum";
import { uploadFile, deleteFile } from "./cloudinary.service";
import { isAgentRole } from "./agent.service";
import { cloudinary } from "../utils/cloudinary";
import { generateSecurePassword } from "../utils/password";
import * as otpService from "./otp.service";
import { config } from "../constants/config";
import { dispatchAuthEmail } from "../queues/queues";

const referralCodeSuffixGenerator = customAlphabet(
  "ABCDEFGHJKLMNPQRSTUVWXYZ23456789",
  4
);

function buildReferralCodePrefix(name: string) {
  const normalizedName = slugify(name, {
    lower: false,
    strict: true,
    trim: true,
  })
    .replace(/[^A-Z0-9]/g, "")
    .toUpperCase();

  return normalizedName.slice(0, 6) || "USER";
}

async function generateUniqueReferralCode(name: string) {
  const prefix = buildReferralCodePrefix(name);
  let referralCode = `${prefix}-${referralCodeSuffixGenerator()}`;

  while (await userModel.exists({ referralCode })) {
    referralCode = `${prefix}-${referralCodeSuffixGenerator()}`;
  }

  return referralCode;
}

async function createUser(
  payload: authValidation.SignupUserRequest["body"] & {
    referredBy?: mongoose.Types.ObjectId | string | null;
  }
) {
  if (await userModel.isEmailTaken(payload.email)) {
    throw new ApiError(httpStatus.BAD_REQUEST, "Email already taken");
  }

  return await userModel.create({
    email: payload.email,
    phone: payload.phone,
    name: payload.name,
    password: payload.password,
    referralCode: await generateUniqueReferralCode(payload.name),
    referredBy: payload.referredBy ?? null,
  });
}

async function createOrganiserUser(payload: {
  name: string;
  email: string;
  phone: string;
  password: string;
}) {
  return await userModel.create({
    name: payload.name,
    email: payload.email,
    phone: payload.phone,
    password: payload.password,
    role: UserRoleEnum.ORGANISER,
    isEmailVerified: true,
    referralCode: await generateUniqueReferralCode(payload.name),
  });
}

/**
 * `users.role` is a natural key against `roles.name`. Before assigning it we must
 * prove the role exists (and is not soft-deleted), otherwise the account would have
 * no permission source and silently fail every authorize() check.
 */
async function assertAssignableRole(role: string) {
  const dbRole = await roleModel.findOne({ name: role, isDeleted: { $ne: true } });
  if (!dbRole) {
    throw new ApiError(httpStatus.BAD_REQUEST, "Selected role does not exist");
  }
  return dbRole;
}

async function inviteUser(payload: {
  name: string;
  email: string;
  phone: string;
  role: string;
  inviterName: string;
  /** Authenticated actor's id (from `req.user`, never the request body). */
  inviterId?: string;
  createdBy?: mongoose.Types.ObjectId | string | null;
  isAgent?: boolean;
}) {
  const email = payload.email.trim().toLowerCase();
  if (await userModel.isEmailTaken(email)) {
    throw new ApiError(httpStatus.CONFLICT, "An account already exists for this email");
  }

  await assertAssignableRole(payload.role);

  const isAgent = isAgentRole(payload.role);

  // Broker linkage: when an agent invites someone, that user becomes their
  // client (`users.agentId`). Admin invites leave it null. The link survives
  // the set-password flow, which only touches password/verification fields.
  let agentId: mongoose.Types.ObjectId | null = null;
  if (payload.inviterId && !isAgent) {
    const inviter = await userModel.findById(payload.inviterId).select("role");
    if (inviter && isAgentRole(inviter.role)) {
      agentId = inviter._id;
    }
  }

  const user = await userModel.create({
    name: payload.name,
    email,
    phone: payload.phone,
    password: generateSecurePassword(),
    role: payload.role,
    isEmailVerified: false,
    referralCode: await generateUniqueReferralCode(payload.name),
    ...(agentId ? { agentId } : {}),
    // New agents start pending; an admin activates them from the agents screen.
    ...(isAgent ? { agentStatus: AgentStatusEnum.PENDING } : {}),
    createdBy: payload.createdBy ?? null,
    // Prefer the client's hint, else derive it from the assigned role.
    isAgent: payload.isAgent ?? isAgent,
  });

  const otpDoc = await otpService.generateResetPasswordOtp(user.id);
  user.invitationStatus = "PENDING";
  user.invitationSentAt = new Date();
  user.invitationExpiresAt = otpDoc.expiredAt;
  await user.save();
  const inviteUrl = `${config.clientDomains.auth}/set-password?email=${encodeURIComponent(email)}&code=${otpDoc.code}&invitation=1`;
  dispatchAuthEmail("user-invitation", {
    name: user.name,
    email,
    role: payload.role,
    inviterName: payload.inviterName,
    inviteUrl,
    expirationMinutes: config.otp.resetPasswordExpirationMinutes,
  });

  return user;
}

async function resendUserInvitation(userId: string, inviterName: string) {
  const user = await getUserById(userId);
  if (!user) throw new ApiError(httpStatus.NOT_FOUND, "User not found");
  if (user.isEmailVerified || user.invitationStatus === "ACCEPTED") {
    throw new ApiError(httpStatus.BAD_REQUEST, "This invitation has already been accepted");
  }

  await otpService.deleteOtpsByUserId(OtpEnum.RESET_PASSWORD, user.id);
  const otpDoc = await otpService.generateResetPasswordOtp(user.id);
  user.invitationStatus = "PENDING";
  user.invitationSentAt = new Date();
  user.invitationExpiresAt = otpDoc.expiredAt;
  await user.save();

  const inviteUrl = `${config.clientDomains.auth}/set-password?email=${encodeURIComponent(user.email)}&code=${otpDoc.code}&invitation=1`;
  await dispatchAuthEmail("user-invitation", {
    name: user.name,
    email: user.email,
    role: user.role,
    inviterName,
    inviteUrl,
    expirationMinutes: config.otp.resetPasswordExpirationMinutes,
  });

  return user;
}

async function revokeUserInvitation(userId: string) {
  const user = await getUserById(userId);
  if (!user) throw new ApiError(httpStatus.NOT_FOUND, "User not found");
  if (user.isEmailVerified || user.invitationStatus === "ACCEPTED") {
    throw new ApiError(httpStatus.BAD_REQUEST, "This invitation has already been accepted");
  }

  await otpService.deleteOtpsByUserId(OtpEnum.RESET_PASSWORD, user.id);
  user.invitationStatus = "REVOKED";
  user.invitationExpiresAt = new Date();
  await user.save();
  return user;
}

async function getUserByEmail(email: string) {
  return await userModel.findOne({ email });
}

async function getUserByReferralCode(referralCode: string) {
  return await userModel.findOne({
    referralCode: referralCode.trim().toUpperCase(),
    isDeleted: { $ne: true },
  });
}

async function getUserById(id: string) {
  return await userModel.findById(id);
}

async function updateUserById(
  id: string,
  payload: UpdateUserPayload,
  mongoClientSession?: mongoose.mongo.ClientSession
) {
  const user = await getUserById(id);
  if (!user) {
    throw new ApiError(httpStatus.NOT_FOUND, "User not found");
  }

  const safePayload = { ...payload } as Record<string, unknown>;
  delete safePayload.createdBy;
  if (!Object.prototype.hasOwnProperty.call(safePayload, "isAgent")) {
    delete safePayload.isAgent;
  }
  Object.assign(user, safePayload);
  if (mongoClientSession) {
    await user.save({ session: mongoClientSession });
  } else {
    await user.save();
  }
  return user;
}

async function ensureUserReferralCode(userId: string) {
  const user = await getUserById(userId);
  if (!user) {
    throw new ApiError(httpStatus.NOT_FOUND, "User not found");
  }

  if (user.referralCode) {
    return user.referralCode;
  }

  user.referralCode = await generateUniqueReferralCode(user.name);
  await user.save();
  return user.referralCode;
}

async function queryUsers(
  filter: Record<string, unknown> = {},
  options: Record<string, unknown> = {}
) {
  if (typeof filter.search === "string" && filter.search) {
    const searchRegex = new RegExp(filter.search, "i");
    filter.$or = [
      { name: searchRegex },
      { email: searchRegex },
      { phone: searchRegex },
    ];
    delete filter.search;
  }

  if (filter.emailVerified !== undefined) {
    filter.isEmailVerified = filter.emailVerified;
    delete filter.emailVerified;
  }

  if (filter.role) {
    if (Array.isArray(filter.role)) {
      filter.role = { $in: filter.role };
    }
  }

  filter.isDeleted = { $ne: true };

  const users = await userModel.paginate(filter, options);
  return users;
}

async function getClientActivities(
  agentId: string,
  clientId: string,
  options: { page?: number; limit?: number } = {}
) {
  const client = await userModel.findOne({ _id: clientId, createdBy: agentId, isDeleted: { $ne: true } }).select("name email");
  if (!client) throw new ApiError(httpStatus.NOT_FOUND, "Client not found");
  const userId = new mongoose.Types.ObjectId(clientId);
  const page = Math.max(1, options.page ?? 1);
  const limit = Math.min(100, Math.max(1, options.limit ?? 25));
  const skip = (page - 1) * limit;
  const fetchCount = skip + limit;
  const sources: Array<{ model: any; type: string; title: string }> = [
    { model: eventBookingModel, type: "EVENT_BOOKING", title: "Event booking" },
    { model: travelFlightBookingModel, type: "FLIGHT_BOOKING", title: "Travel ticket" },
    { model: travelPackageBookingModel, type: "TRAVEL_PACKAGE", title: "Travel package" },
    { model: consultAppointmentBookingModel, type: "CONSULTATION", title: "Consultation" },
    { model: consultInstructorBookingModel, type: "INSTRUCTOR_BOOKING", title: "Instructor booking" },
    { model: taxFilingModel, type: "TAX_FILING", title: "Tax filing" },
    { model: taxExpertBookingModel, type: "TAX_EXPERT_BOOKING", title: "Tax expert booking" },
    { model: loanInquiryModel, type: "LOAN_INQUIRY", title: "Loan inquiry" },
  ];
  const [records, counts] = await Promise.all([
    Promise.all(sources.map(async ({ model, type, title }) => {
      const rows = await model
        .find({ userId, isDeleted: { $ne: true } })
        .sort({ createdAt: -1 })
        .limit(fetchCount)
        .lean();
      return rows.map((row: any) => ({ id: row._id.toString(), type, title, referenceNumber: row.referenceNumber ?? null, status: row.status ?? row.workflow?.status ?? row.payment?.status ?? "Submitted", createdAt: row.createdAt }));
    })),
    Promise.all(sources.map(({ model }) =>
      model.countDocuments({ userId, isDeleted: { $ne: true } })
    )),
  ]);
  const totalResults = counts.reduce((sum, count) => sum + count, 0);
  const activities = records
    .flat()
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(skip, skip + limit);
  return {
    client,
    activities,
    total: totalResults,
    totalResults,
    totalPages: Math.ceil(totalResults / limit),
    page,
    limit,
  };
}

// Avatar management methods
async function uploadAvatar(userId: string, file: Express.Multer.File) {
  const user = await getUserById(userId);
  if (!user) {
    throw new ApiError(httpStatus.NOT_FOUND, "User not found");
  }

  try {
    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      throw new ApiError(httpStatus.BAD_REQUEST, "File size must be less than 5MB");
    }

    // Validate file type
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif'];
    if (!allowedTypes.includes(file.mimetype)) {
      throw new ApiError(httpStatus.BAD_REQUEST, "Only JPEG, JPG, PNG, and GIF files are allowed");
    }

    const uploadResult = await uploadFile(file);

    if (user.avatar) {
      const publicId = user.avatar.split('/').pop()?.split('.')[0];
      if (publicId) {
        try {
          await new Promise((resolve, reject) => {
            cloudinary.uploader.destroy(publicId, (error: any, result: any) => {
              if (error) reject(error);
              else resolve(result);
            });
          });
        } catch (deleteError) {
          logger.warn("Failed to delete old avatar for user %s: %s", userId, deleteError);
          // Don't throw error for failed deletion of old avatar, just log it
        }
      }
    }

    user.avatar = uploadResult.secure_url;
    await user.save();

    return user;
  } catch (error) {
    // Provide specific error messages based on the type of error
    if (error instanceof ApiError) {
      throw error; // Re-throw validation errors
    }

    // Handle Cloudinary-specific errors
    if (error && typeof error === 'object' && 'message' in error) {
      const errorMessage = error.message as string;

      if (errorMessage.includes('Invalid file') || errorMessage.includes('Invalid image')) {
        throw new ApiError(httpStatus.BAD_REQUEST, "Invalid image file. Please upload a valid image.");
      }

      if (errorMessage.includes('API key') || errorMessage.includes('API secret')) {
        throw new ApiError(httpStatus.INTERNAL_SERVER_ERROR, "Cloudinary configuration error. Please contact support.");
      }

      if (errorMessage.includes('quota') || errorMessage.includes('limit')) {
        throw new ApiError(httpStatus.INTERNAL_SERVER_ERROR, "Upload limit exceeded. Please contact support.");
      }

      if (errorMessage.includes('network') || errorMessage.includes('timeout')) {
        throw new ApiError(httpStatus.REQUEST_TIMEOUT, "Upload timed out. Please try again.");
      }
    }

    // Log the full error for debugging
    logger.error("Avatar upload failed for user %s: %s", userId, error);

    // Provide a user-friendly generic error message
    throw new ApiError(httpStatus.INTERNAL_SERVER_ERROR, "Failed to upload avatar. Please try again or contact support if the problem persists.");
  }
}

async function deleteAvatar(userId: string) {
  const user = await getUserById(userId);
  if (!user) {
    throw new ApiError(httpStatus.NOT_FOUND, "User not found");
  }

  if (!user.avatar) {
    throw new ApiError(httpStatus.BAD_REQUEST, "No avatar to delete");
  }

  try {
    const publicId = user.avatar.split('/').pop()?.split('.')[0];
    if (publicId) {
      await new Promise((resolve, reject) => {
        cloudinary.uploader.destroy(publicId, (error: any, result: any) => {
          if (error) reject(error);
          else resolve(result);
        });
      });
    }

    user.avatar = "";
    await user.save();

    return user;
  } catch (error) {
    // Handle Cloudinary-specific errors
    if (error && typeof error === 'object' && 'message' in error) {
      const errorMessage = error.message as string;

      if (errorMessage.includes('API key') || errorMessage.includes('API secret')) {
        throw new ApiError(httpStatus.INTERNAL_SERVER_ERROR, "Cloudinary configuration error. Please contact support.");
      }

      if (errorMessage.includes('network') || errorMessage.includes('timeout')) {
        throw new ApiError(httpStatus.REQUEST_TIMEOUT, "Delete operation timed out. Please try again.");
      }
    }

    // Log the full error for debugging
    logger.error("Avatar deletion failed for user %s: %s", userId, error);

    // Provide a user-friendly generic error message
    throw new ApiError(httpStatus.INTERNAL_SERVER_ERROR, "Failed to delete avatar. Please try again or contact support if the problem persists.");
  }
}

// Address management methods
async function addAddress(userId: string, addressData: any) {
  const user = await getUserById(userId);
  if (!user) {
    throw new ApiError(httpStatus.NOT_FOUND, "User not found");
  }

  const newAddress = {
    id: Date.now().toString(),
    ...addressData,
  };

  // If this is the first address, set it as default
  if (user.addresses.length === 0) {
    newAddress.isDefault = true;
  } else if (addressData.isDefault) {
    // If setting as default, unset other defaults
    user.addresses.forEach(addr => addr.isDefault = false);
  }

  user.addresses.push(newAddress);
  await user.save();

  return user;
}

async function updateAddress(userId: string, addressId: string, addressData: any) {
  const user = await getUserById(userId);
  if (!user) {
    throw new ApiError(httpStatus.NOT_FOUND, "User not found");
  }

  const addressIndex = user.addresses.findIndex(addr => addr.id === addressId);
  if (addressIndex === -1) {
    throw new ApiError(httpStatus.NOT_FOUND, "Address not found");
  }

  // Update address
  Object.assign(user.addresses[addressIndex], addressData);

  // Handle default address logic
  if (addressData.isDefault) {
    user.addresses.forEach((addr, index) => {
      if (index !== addressIndex) addr.isDefault = false;
    });
  }

  await user.save();
  return user;
}

async function deleteAddress(userId: string, addressId: string) {
  const user = await getUserById(userId);
  if (!user) {
    throw new ApiError(httpStatus.NOT_FOUND, "User not found");
  }

  const addressIndex = user.addresses.findIndex(addr => addr.id === addressId);
  if (addressIndex === -1) {
    throw new ApiError(httpStatus.NOT_FOUND, "Address not found");
  }

  user.addresses.splice(addressIndex, 1);

  // If deleted address was default, set first address as default
  if (user.addresses.length > 0 && !user.addresses.some(addr => addr.isDefault)) {
    user.addresses[0].isDefault = true;
  }

  await user.save();
  return user;
}

async function setDefaultAddress(userId: string, addressId: string) {
  const user = await getUserById(userId);
  if (!user) {
    throw new ApiError(httpStatus.NOT_FOUND, "User not found");
  }

  const address = user.addresses.find(addr => addr.id === addressId);
  if (!address) {
    throw new ApiError(httpStatus.NOT_FOUND, "Address not found");
  }

  // Set all addresses as non-default, then set selected as default
  user.addresses.forEach(addr => addr.isDefault = false);
  address.isDefault = true;

  await user.save();
  return user;
}

async function deleteUserById(userId: string) {
  const user = await getUserById(userId);
  if (!user) {
    throw new ApiError(httpStatus.NOT_FOUND, "User not found");
  }

  // Delete user avatar from cloudinary if exists
  if (user.avatar) {
    const publicId = user.avatar.split('/').pop()?.split('.')[0];
    if (publicId) {
      await deleteFile(publicId);
    }
  }
  const deletedAt = new Date();
  user.email = `${user.email}__deleted_${deletedAt.getTime()}`;
  user.isDeleted = true;
  user.deletedAt = deletedAt;
  await user.save();

  return user;
}

export {
  createUser,
  assertAssignableRole,
  inviteUser,
  resendUserInvitation,
  revokeUserInvitation,
  createOrganiserUser,
  getUserByEmail,
  getUserByReferralCode,
  getUserById,
  updateUserById,
  ensureUserReferralCode,
  queryUsers,
  getClientActivities,
  uploadAvatar,
  deleteAvatar,
  addAddress,
  updateAddress,
  deleteAddress,
  setDefaultAddress,
  deleteUserById,
};
