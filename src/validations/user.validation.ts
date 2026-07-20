import { z } from "zod";
import mongoose from "mongoose";

import { AgentStatusEnum } from "../lib/enums/agentStatus.enum";
import { ModuleEnum } from "../models";

const getUsers = z.object({
  query: z.object({
    limit: z.coerce
      .number({
        message: "Limit must be number",
      })
      .optional(),
    page: z.coerce
      .number({
        message: "Page must be number",
      })
      .optional(),
    search: z.string().optional(),
    role: z
      .union([
        z.string().min(1, "Role is invalid"),
        z.array(z.string().min(1, "Role is invalid")),
      ])
      .optional(),
    emailVerified: z
      .union([
        z.literal("true").transform(() => true),
        z.literal("false").transform(() => false),
      ])
      .optional(),
    sortBy: z.string().optional(),
    fiscalYear: z.union([z.string(), z.array(z.string())]).optional(),
  }),
});

type GetUsersRequest = z.infer<typeof getUsers>;

const getUserById = z.object({
  params: z.object({
    userId: z.string().refine(
      (val) => {
        return mongoose.isValidObjectId(val);
      },
      {
        message: "UserId is invalid",
      }
    ),
  }),
});

type GetUserByIdRequest = z.infer<typeof getUserById>;

const updateUserRoleById = z.object({
  params: z.object({
    userId: z.string().refine(
      (val) => {
        return mongoose.isValidObjectId(val);
      },
      {
        message: "User id is invalid",
      }
    ),
  }),
  body: z.object({
    role: z.string().min(1, "Role is required"),
  }),
});

type UpdateUserRoleByIdRequest = z.infer<typeof updateUserRoleById>;

const createAgent = z.object({
  body: z.object({
    moduleId: z.nativeEnum(ModuleEnum, {
      message: "Invalid module ID",
    }),
    name: z.string().min(2, "Name must be at least 2 characters"),
    email: z.string().email("Invalid email format"),
    phone: z.string().min(10, "Phone number must be at least 10 digits"),
    status: z.nativeEnum(AgentStatusEnum, {
      message: "Invalid agent status",
    }).optional(),
  }),
});

type CreateAgentRequest = z.infer<typeof createAgent>;

const updateAgentStatus = z.object({
  params: z.object({
    agentId: z.string().refine(
      (val) => {
        return mongoose.isValidObjectId(val);
      },
      {
        message: "Agent ID is invalid",
      }
    ),
  }),
  body: z.object({
    status: z.nativeEnum(AgentStatusEnum, {
      message: "Invalid agent status",
    }),
  }),
});

type UpdateAgentStatusRequest = z.infer<typeof updateAgentStatus>;

const assignUserToAgent = z.object({
  body: z.object({
    userId: z.string().refine(
      (val) => {
        return mongoose.isValidObjectId(val);
      },
      {
        message: "User ID is invalid",
      }
    ).optional(),
    userIds: z.array(z.string().refine(
      (val) => {
        return mongoose.isValidObjectId(val);
      },
      {
        message: "User ID is invalid",
      }
    )).optional(),
    agentId: z.string().refine(
      (val) => {
        return mongoose.isValidObjectId(val);
      },
      {
        message: "Agent ID is invalid",
      }
    ),
  }).refine(
    (data) => data.userId || data.userIds,
    {
      message: "Either userId or userIds is required",
      path: ["userId"]
    }
  ),
});

type AssignUserToAgentRequest = z.infer<typeof assignUserToAgent>;

const addAddress = z.object({
  body: z.object({
    label: z.enum(['home', 'work', 'other'], {
      message: "Label must be 'home', 'work', or 'other'"
    }),
    name: z.string().min(2, "Name must be at least 2 characters"),
    phone: z.string().min(10, "Phone number must be at least 10 digits"),
    line1: z.string().min(2, "Address line 1 must be at least 2 characters"),
    line2: z.string().optional(),
    city: z.string().min(2, "City must be at least 2 characters"),
    state: z.string().min(2, "State must be at least 2 characters"),
    zip: z.string().min(3, "ZIP code must be at least 3 characters"),
    isDefault: z.boolean().optional().default(false),
  }),
});

type AddAddressRequest = z.infer<typeof addAddress>;

const updateAddress = z.object({
  params: z.object({
    addressId: z.string().min(1, "Address ID is required"),
  }),
  body: z.object({
    label: z.enum(['home', 'work', 'other'], {
      message: "Label must be 'home', 'work', or 'other'"
    }).optional(),
    name: z.string().min(2, "Name must be at least 2 characters").optional(),
    phone: z.string().min(10, "Phone number must be at least 10 digits").optional(),
    line1: z.string().min(2, "Address line 1 must be at least 2 characters").optional(),
    line2: z.string().optional(),
    city: z.string().min(2, "City must be at least 2 characters").optional(),
    state: z.string().min(2, "State must be at least 2 characters").optional(),
    zip: z.string().min(3, "ZIP code must be at least 3 characters").optional(),
    isDefault: z.boolean().optional(),
  }),
});

type UpdateAddressRequest = z.infer<typeof updateAddress>;

const updateMyProfile = z.object({
  body: z.object({
    name: z.string().min(2, "Name must be at least 2 characters").optional(),
    email: z.string().email("Invalid email format").optional(),
    phone: z.string().min(10, "Phone number must be at least 10 digits").optional(),
    addresses: z.array(z.object({
      id: z.string().optional(),
      label: z.enum(['home', 'work', 'other'], {
        message: "Label must be 'home', 'work', or 'other'"
      }),
      name: z.string().min(2, "Name must be at least 2 characters"),
      phone: z.string().min(10, "Phone number must be at least 10 digits"),
      line1: z.string().min(2, "Address line 1 must be at least 2 characters"),
      line2: z.string().optional(),
      city: z.string().min(2, "City must be at least 2 characters"),
      state: z.string().min(2, "State must be at least 2 characters"),
      zip: z.string().min(3, "ZIP code must be at least 3 characters"),
      isDefault: z.boolean().optional().default(false),
    })).optional(),
    language: z.string().optional(),
    occupation: z.string().optional(),
    servicesInterested: z.array(z.string()).optional(),
    emergencyContact: z.object({
      name: z.string().optional(),
      phone: z.string().optional(),
      relation: z.string().optional(),
    }).optional(),
    communicationPreference: z.array(z.string()).optional(),
    additionalInfo: z.string().optional(),
  }),
});

type UpdateMyProfileRequest = z.infer<typeof updateMyProfile>;

export {
  getUsers,
  type GetUsersRequest,
  getUserById,
  type GetUserByIdRequest,
  updateUserRoleById,
  type UpdateUserRoleByIdRequest,
  createAgent,
  type CreateAgentRequest,
  updateAgentStatus,
  type UpdateAgentStatusRequest,
  assignUserToAgent,
  type AssignUserToAgentRequest,
  addAddress,
  type AddAddressRequest,
  updateAddress,
  type UpdateAddressRequest,
  updateMyProfile,
  type UpdateMyProfileRequest,
};
