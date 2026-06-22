import { z } from "zod";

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
    fiscalYear: z.string().optional(),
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

export {
  getLoyaltyTransactions,
  type GetLoyaltyTransactionsRequest,
  getMyLoyaltyTransactions,
  type GetMyLoyaltyTransactionsRequest,
};
