import { z } from "zod";
import { isValidObjectId } from "mongoose";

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
    user: z.string().optional(),
    fiscalYear: z.union([z.string(), z.array(z.string())]).optional(),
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
  }),
});

type GetMyLoyaltyTransactionsRequest = z.infer<typeof getMyLoyaltyTransactions>;

const deleteLoyaltyTransactionById = z.object({
  params: z.object({
    transactionId: z.string().refine((val) => isValidObjectId(val), {
      message: "TransactionId is invalid",
    }),
  }),
});

type DeleteLoyaltyTransactionByIdRequest = z.infer<typeof deleteLoyaltyTransactionById>;

export {
  getLoyaltyTransactions,
  type GetLoyaltyTransactionsRequest,
  getMyLoyaltyTransactions,
  type GetMyLoyaltyTransactionsRequest,
  deleteLoyaltyTransactionById,
  type DeleteLoyaltyTransactionByIdRequest,
};
