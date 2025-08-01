import { z } from "zod";

const getUsers = z.object({
  query: z.object({
    limit: z.coerce.number().optional(),
    page: z.coerce.number().optional(),
    name: z.string().optional(),
    role: z.string().optional(),
    sortBy: z.string().optional(),
  }),
});

type GetUsersRequest = z.infer<typeof getUsers>;

export { getUsers, type GetUsersRequest };
