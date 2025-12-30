import { z } from "zod";
import mongoose from "mongoose";

const getLoyaltyTransactions = z.object({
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
    sortBy: z.string().optional(),
    userId: z
      .string()
      .refine(
        (val) => {
          return mongoose.isValidObjectId(val);
        },
        {
          message: "User id is invalid",
        }
      )
      .optional(),
  }),
});

type GetLoyaltyTransactionsRequest = z.infer<typeof getLoyaltyTransactions>;

const getMyLoyaltyTransactions = z.object({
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
    sortBy: z.string().optional(),
  }),
});

type GetMyLoyaltyTransactionsRequest = z.infer<typeof getMyLoyaltyTransactions>;

export {
  getLoyaltyTransactions,
  type GetLoyaltyTransactionsRequest,
  getMyLoyaltyTransactions,
  type GetMyLoyaltyTransactionsRequest,
};
