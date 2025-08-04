import { z } from "zod";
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
      .nativeEnum(UserRoleEnum, {
        message: "Role is invalid",
      })
      .optional(),
    sortBy: z.string().optional(),
  }),
});

type GetUsersRequest = z.infer<typeof getUsers>;

export { getUsers, type GetUsersRequest };
