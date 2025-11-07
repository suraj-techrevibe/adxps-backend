import { z } from "zod";
import mongoose from "mongoose";

const createRemitCurrency = z.object({
  body: z
    .object({
      code: z
        .string({
          required_error: "Code is required",
          invalid_type_error: "Code must be string",
        })
        .length(3, {
          message: "Code must be of 3 characters long",
        }),
      country: z
        .string({
          required_error: "Country code is required",
          invalid_type_error: "Country code must be string",
        })
        .length(2, {
          message: "Country code must be of 2 characters long",
        }),
      isConversionAllowed: z
        .boolean({
          invalid_type_error: "IsConversionAllowed must be boolean",
        })
        .optional(),
      conversions: z
        .array(
          z.object({
            target: z.string({
              required_error: "Target currency is required",
              invalid_type_error: "Target currency must be string",
            }),
            rate: z
              .number({
                required_error: "Currency rate is required",
                invalid_type_error: "Currency rate must be number",
              })
              .gt(0, {
                message: "Currency rate must be greater than 0",
              }),
            fee: z
              .number({
                required_error: "Currency fee is required",
                invalid_type_error: "Currency fee must be number",
              })
              .gte(0, {
                message: "Currency fee must not be less than 0",
              }),
            defaultAmount: z
              .number({
                required_error: "Default amount is required",
                invalid_type_error: "Default amount must be number",
              })
              .gte(0, {
                message: "Default amount must not be less than 0",
              }),
            isDefault: z
              .boolean({
                invalid_type_error: "IsDefault must be boolean",
              })
              .optional(),
          }),
          {
            invalid_type_error: "Conversions must be array",
          }
        )
        .optional(),
      isDefault: z
        .boolean({
          invalid_type_error: "IsDefault must be boolean",
        })
        .optional(),
    })
    .superRefine((values, ctx) => {
      if (values.isConversionAllowed) {
        if (!values.conversions) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["conversions"],
            message: "Conversions is required",
          });
        } else {
          const hasSelfTarget = values.conversions.some(
            (conv) => conv.target === values.code
          );

          const targets = values.conversions.map((conv) => conv.target);
          const duplicates = targets.filter(
            (item, index) => targets.indexOf(item) !== index
          );

          const defaultCount = values.conversions.filter(
            (c) => c.isDefault === true
          ).length;

          if (hasSelfTarget) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              path: ["conversions"],
              message: "Conversions cannot include the base currency code",
            });
          } else if (duplicates.length > 0) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              path: ["conversions"],
              message: "Conversions cannot include duplicate codes",
            });
          } else if (defaultCount > 1) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              message: "Only one conversion can be marked as default.",
              path: ["conversions"],
            });
          }
        }
      }
    }),
});

type CreateRemitCurrencyRequest = z.infer<typeof createRemitCurrency>;

const getPublicRemitCurrencies = z.object({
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

type GetPublicRemitCurrenciesRequest = z.infer<typeof getPublicRemitCurrencies>;

const getPublicRemitCurrency = z.object({
  params: z.object({
    currencyId: z.string().refine(
      (val) => {
        return mongoose.isValidObjectId(val);
      },
      {
        message: "CurrencyId is invalid",
      }
    ),
  }),
});

type GetPublicRemitCurrencyRequest = z.infer<typeof getPublicRemitCurrency>;

const getRemitCurrencies = z.object({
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
    code: z.string().optional(),
    excludeCode: z.string().optional(),
  }),
});

type GetRemitCurrenciesRequest = z.infer<typeof getRemitCurrencies>;

const getRemitCurrency = z.object({
  params: z.object({
    currencyId: z.string().refine(
      (val) => {
        return mongoose.isValidObjectId(val);
      },
      {
        message: "CurrencyId is invalid",
      }
    ),
  }),
});

type GetRemitCurrencyRequest = z.infer<typeof getRemitCurrency>;

const updateRemitCurrency = z.object({
  params: z.object({
    currencyId: z.string().refine(
      (val) => {
        return mongoose.isValidObjectId(val);
      },
      {
        message: "CurrencyId is invalid",
      }
    ),
  }),
  body: z
    .object({
      code: z
        .string({
          invalid_type_error: "Code must be string",
        })
        .length(3, {
          message: "Code must be of 3 characters long",
        })
        .optional(),
      country: z
        .string({
          invalid_type_error: "Country code must be string",
        })
        .length(2, {
          message: "Country code must be of 2 characters long",
        })
        .optional(),
      isConversionAllowed: z
        .boolean({
          invalid_type_error: "IsConversionAllowed must be boolean",
        })
        .optional(),
      conversions: z
        .array(
          z.object({
            target: z.string({
              required_error: "Target currency is required",
              invalid_type_error: "Target currency must be string",
            }),
            rate: z
              .number({
                required_error: "Currency rate is required",
                invalid_type_error: "Currency rate must be number",
              })
              .gt(0, {
                message: "Currency rate must be greater than 0",
              }),
            fee: z
              .number({
                required_error: "Currency fee is required",
                invalid_type_error: "Currency fee must be number",
              })
              .gte(0, {
                message: "Currency fee must not be less than 0",
              }),
            defaultAmount: z
              .number({
                required_error: "Default amount is required",
                invalid_type_error: "Default amount must be number",
              })
              .gte(0, {
                message: "Default amount must not be less than 0",
              }),
            isDefault: z
              .boolean({
                invalid_type_error: "IsDefault must be boolean",
              })
              .optional(),
          }),
          {
            invalid_type_error: "Conversions must be array",
          }
        )
        .optional(),
      isDefault: z
        .boolean({
          invalid_type_error: "IsDefault must be boolean",
        })
        .optional(),
    })
    .superRefine((values, ctx) => {
      if (values.isConversionAllowed) {
        if (!values.conversions) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["conversions"],
            message: "Conversions is required",
          });
        } else {
          const hasSelfTarget = values.conversions.some(
            (conv) => conv.target === values.code
          );

          const targets = values.conversions.map((conv) => conv.target);
          const duplicates = targets.filter(
            (item, index) => targets.indexOf(item) !== index
          );

          const defaultCount = values.conversions.filter(
            (c) => c.isDefault === true
          ).length;

          if (hasSelfTarget) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              path: ["conversions"],
              message: "Conversions cannot include the base currency code",
            });
          } else if (duplicates.length > 0) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              path: ["conversions"],
              message: "Conversions cannot include duplicate codes",
            });
          } else if (defaultCount > 1) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              message: "Only one conversion can be marked as default.",
              path: ["conversions"],
            });
          }
        }
      }
    }),
});

type UpdateRemitCurrencyRequest = z.infer<typeof updateRemitCurrency>;

const deleteRemitCurrency = z.object({
  params: z.object({
    currencyId: z.string().refine(
      (val) => {
        return mongoose.isValidObjectId(val);
      },
      {
        message: "CurrencyId is invalid",
      }
    ),
  }),
});

type DeleteRemitCurrencyRequest = z.infer<typeof deleteRemitCurrency>;

export {
  createRemitCurrency,
  type CreateRemitCurrencyRequest,
  getRemitCurrencies,
  type GetRemitCurrenciesRequest,
  getRemitCurrency,
  type GetRemitCurrencyRequest,
  getPublicRemitCurrencies,
  type GetPublicRemitCurrenciesRequest,
  getPublicRemitCurrency,
  type GetPublicRemitCurrencyRequest,
  updateRemitCurrency,
  type UpdateRemitCurrencyRequest,
  deleteRemitCurrency,
  type DeleteRemitCurrencyRequest,
};
