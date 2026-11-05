import { z } from "zod";
import mongoose from "mongoose";
import { UserRightEnum } from "../lib/enums/userRight.enum";
import { ModuleEnum } from "../models";

const createRole = z.object({
  body: z.object({
    name: z.string().min(2, "Name must be at least 2 characters"),
    label: z.string().trim().optional(),
    description: z.string().optional(),
    permissions: z.array(z.nativeEnum(UserRightEnum)).optional().default([]),
    modules: z.array(z.nativeEnum(ModuleEnum)).optional().default([]),
  }),
});

type CreateRoleRequest = z.infer<typeof createRole>;

const updateRole = z.object({
  params: z.object({
    roleId: z.string().refine((val) => mongoose.isValidObjectId(val), {
      message: "Role ID is invalid",
    }),
  }),
  body: z.object({
    name: z.string().min(2, "Name must be at least 2 characters").optional(),
    label: z.string().trim().optional(),
    description: z.string().optional(),
    permissions: z.array(z.nativeEnum(UserRightEnum)).optional(),
    modules: z.array(z.nativeEnum(ModuleEnum)).optional(),
  }),
});

type UpdateRoleRequest = z.infer<typeof updateRole>;

const getRole = z.object({
  params: z.object({
    roleId: z.string().refine((val) => mongoose.isValidObjectId(val), {
      message: "Role ID is invalid",
    }),
  }),
});

type GetRoleRequest = z.infer<typeof getRole>;

const deleteRole = z.object({
  params: z.object({
    roleId: z.string().refine((val) => mongoose.isValidObjectId(val), {
      message: "Role ID is invalid",
    }),
  }),
});

type DeleteRoleRequest = z.infer<typeof deleteRole>;

const queryRoles = z.object({
  query: z.object({
    name: z.string().optional(),
    limit: z.coerce.number().optional(),
    page: z.coerce.number().optional(),
    sortBy: z.string().optional(),
    fiscalYear: z.union([z.string(), z.array(z.string())]).optional(),
  }),
});

type QueryRolesRequest = z.infer<typeof queryRoles>;

export {
  createRole,
  type CreateRoleRequest,
  updateRole,
  type UpdateRoleRequest,
  getRole,
  type GetRoleRequest,
  deleteRole,
  type DeleteRoleRequest,
  queryRoles,
  type QueryRolesRequest,
};
