import { z } from "zod";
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

export {
  getUsers,
  type GetUsersRequest,
  getUserById,
  type GetUserByIdRequest,
  updateUserRoleById,
  type UpdateUserRoleByIdRequest,
};
