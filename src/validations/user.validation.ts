import { z } from "zod";
import mongoose from "mongoose";

import { UserRoleEnum } from "../lib/enums/userRole.enum";
import { AgentStatusEnum } from "../lib/enums/agentStatus.enum";
import { ModuleEnum } from "../models";
import status from "http-status";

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
    role: z
      .union([
        z.nativeEnum(UserRoleEnum, {
          message: "Role is invalid",
        }),
        z.array(
          z.nativeEnum(UserRoleEnum, {
            message: "Role is invalid",
          })
        ),
      ])
      .optional(),
    sortBy: z.string().optional(),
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
    role: z.nativeEnum(UserRoleEnum, {
      message: "Role is invalid",
    }),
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
};
