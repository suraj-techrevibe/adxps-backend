import mongoose from "mongoose";
import httpStatus from "http-status";
import { customAlphabet } from "nanoid";
import slugify from "slugify";

import { userModel } from "../models";
import { ApiError } from "../utils/apiError";
import { authValidation } from "../validations";
import { UpdateUserPayload } from "../lib/types";
import { UserRoleEnum } from "../lib/enums/userRole.enum";
import { AgentStatusEnum } from "../lib/enums/agentStatus.enum";
import { uploadFile, deleteFile } from "./cloudinary.service";
import { cloudinary } from "../utils/cloudinary";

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

  if (await userModel.isPhoneTaken(payload.phone)) {
    throw new ApiError(httpStatus.BAD_REQUEST, "Phone already taken");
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

  // Auto-assign moduleId based on role if role is changed and moduleId is not explicitly provided
  if (payload.role && payload.moduleId === undefined) {
    if (payload.role.startsWith("EVENT_")) payload.moduleId = "EVENTS";
    else if (payload.role.startsWith("TRAVEL_")) payload.moduleId = "TRAVEL";
    else if (payload.role.startsWith("CONSULT_")) payload.moduleId = "CONSULT";
    else if (payload.role.startsWith("TAXATION_")) payload.moduleId = "TAXATION";
    else if ([UserRoleEnum.ADMIN, UserRoleEnum.SUPER_ADMIN, UserRoleEnum.USER].includes(payload.role as UserRoleEnum)) {
      payload.moduleId = null;
    }
  }

  Object.assign(user, payload);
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
  filter: Record<string, any> = {},
  options: Record<string, any> = {}
) {
  if (filter.search) {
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

// Hierarchical user management methods

async function createAgent(
  adminId: string,
  moduleId: string,
  payload: authValidation.SignupUserRequest["body"]
) {
  const admin = await getUserById(adminId);
  if (!admin) {
    throw new ApiError(httpStatus.NOT_FOUND, "Admin not found");
  }

  // Determine agent role based on module
  let agentRole: string;
  switch (moduleId) {
    case "EVENTS":
      agentRole = UserRoleEnum.EVENT_AGENT;
      break;
    case "TRAVEL":
      agentRole = UserRoleEnum.TRAVEL_AGENT;
      break;
    case "CONSULT":
      agentRole = UserRoleEnum.CONSULT_AGENT;
      break;
    case "TAXATION":
      agentRole = UserRoleEnum.TAXATION_AGENT;
      break;
    default:
      throw new ApiError(httpStatus.BAD_REQUEST, "Invalid module ID");
  }

  // Check if email/phone already exists
  if (await userModel.isEmailTaken(payload.email)) {
    throw new ApiError(httpStatus.BAD_REQUEST, "Email already taken");
  }

  if (await userModel.isPhoneTaken(payload.phone)) {
    throw new ApiError(httpStatus.BAD_REQUEST, "Phone already taken");
  }

  const { referralCode: _ignoredReferralCode, ...agentPayload } = payload;

  const agentData = {
    ...agentPayload,
    role: agentRole,
    managedBy: adminId,
    moduleId: moduleId,
    agentStatus: AgentStatusEnum.ACTIVE,
    referralCode: await generateUniqueReferralCode(payload.name),
  };

  return await userModel.create(agentData);
}

async function getAgentsByAdmin(adminId: string, moduleId?: string) {
  const filter: any = { managedBy: adminId };
  if (moduleId) {
    filter.moduleId = moduleId;
  }

  const agents = await userModel.paginate(filter, {});
  return agents;
}

async function getAgentsByModule(moduleId: string) {
  const agents = await userModel.paginate(
    { moduleId: moduleId, role: { $regex: "AGENT" } },
    {}
  );
  return agents;
}

async function getManagedUsersByAgent(agentId: string) {
  const users = await userModel.paginate({ agentId: agentId }, {});
  return users;
}

async function assignUserToAgent(userId: string, agentId: string) {
  const user = await getUserById(userId);
  const agent = await getUserById(agentId);

  if (!user || !agent) {
    throw new ApiError(httpStatus.NOT_FOUND, "User or agent not found");
  }

  if (!agent.role.endsWith("_AGENT")) {
    throw new ApiError(httpStatus.BAD_REQUEST, "Invalid agent role");
  }

  // Ensure agent and user are in the same module
  if (user.moduleId && agent.moduleId !== user.moduleId) {
    throw new ApiError(
      httpStatus.BAD_REQUEST,
      "Agent and user must be in the same module"
    );
  }

  user.agentId = agent._id;
  user.moduleId = agent.moduleId;
  await user.save();

  return user;
}

async function updateAgentStatus(agentId: string, status: string) {
  const agent = await getUserById(agentId);
  if (!agent) {
    throw new ApiError(httpStatus.NOT_FOUND, "Agent not found");
  }

  if (!Object.values(AgentStatusEnum).includes(status as AgentStatusEnum)) {
    throw new ApiError(httpStatus.BAD_REQUEST, "Invalid agent status");
  }

  agent.agentStatus = status;
  await agent.save();

  // If agent is terminated, reassign their users to admin
  if (status === AgentStatusEnum.TERMINATED) {
    await userModel.updateMany(
      { agentId: agentId },
      { agentId: agent.managedBy, moduleId: null }
    );
  }

  return agent;
}

async function getHierarchyStats(adminId: string) {
  const admin = await getUserById(adminId);
  if (!admin) {
    throw new ApiError(httpStatus.NOT_FOUND, "Admin not found");
  }

  const stats = {
    totalAgents: 0,
    activeAgents: 0,
    inactiveAgents: 0,
    totalManagedUsers: 0,
    moduleBreakdown: {
      EVENTS: { agents: 0, users: 0 },
      TRAVEL: { agents: 0, users: 0 },
      CONSULT: { agents: 0, users: 0 },
      TAXATION: { agents: 0, users: 0 },
    },
  };

  // Get all agents managed by this admin
  const agents = await userModel.find({ managedBy: adminId });
  stats.totalAgents = agents.length;

  for (const agent of agents) {
    if (agent.agentStatus === AgentStatusEnum.ACTIVE) {
      stats.activeAgents++;
    } else {
      stats.inactiveAgents++;
    }

    // Count managed users for this agent
    const userCount = await userModel.countDocuments({ agentId: agent._id });
    stats.totalManagedUsers += userCount;

    // Update module breakdown
    if (agent.moduleId) {
      stats.moduleBreakdown[agent.moduleId as keyof typeof stats.moduleBreakdown].agents++;
      stats.moduleBreakdown[agent.moduleId as keyof typeof stats.moduleBreakdown].users += userCount;
    }
  }

  return stats;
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
          console.warn(`Failed to delete old avatar for user ${userId}:`, deleteError);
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
    console.error(`Avatar upload failed for user ${userId}:`, error);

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
    console.error(`Avatar deletion failed for user ${userId}:`, error);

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

  user.isDeleted = true;
  user.deletedAt = new Date();
  await user.save();

  return user;
}

export {
  createUser,
  createOrganiserUser,
  getUserByEmail,
  getUserByReferralCode,
  getUserById,
  updateUserById,
  ensureUserReferralCode,
  queryUsers,
  createAgent,
  getAgentsByAdmin,
  getAgentsByModule,
  getManagedUsersByAgent,
  assignUserToAgent,
  updateAgentStatus,
  getHierarchyStats,
  uploadAvatar,
  deleteAvatar,
  addAddress,
  updateAddress,
  deleteAddress,
  setDefaultAddress,
  deleteUserById,
};
