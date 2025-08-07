import { nativeEnum, z } from "zod";
import mongoose from "mongoose";

import { UserRoleEnum } from "../lib/enums/userRole.enum";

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

const getUser = z.object({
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

type GetUserRequest = z.infer<typeof getUser>;

const updateUser = z.object({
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
  body: z.object({
    name: z
      .string({
        message: "Name must be string",
      })
      .trim()
      .min(2, {
        message: "Name must be at least 2 characters",
      })
      .optional(),
    role: z
      .nativeEnum(UserRoleEnum, {
        message: "Role is invalid",
      })
      .optional(),
    isEmailVerified: z
      .boolean({
        message: "IsEmailVerified must be boolean",
      })
      .optional(),
  }),
});

type UpdateUserRequest = z.infer<typeof updateUser>;

export {
  getUsers,
  type GetUsersRequest,
  getUser,
  type GetUserRequest,
  updateUser,
  type UpdateUserRequest,
};
