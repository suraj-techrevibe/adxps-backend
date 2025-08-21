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
      rate: z
        .number({
          required_error: "Rate is required",
          invalid_type_error: "Rate must be number",
        })
        .gt(0, {
          message: "Rate must be greater than 0.",
        }),
      countryCode: z
        .string({
          required_error: "CountryCode is required",
          invalid_type_error: "CountryCode must be string",
        })
        .length(2, {
          message: "CountryCode must be of 2 characters long",
        }),
      fee: z
        .number({
          required_error: "Fee is required",
          invalid_type_error: "Fee must be number",
        })
        .gte(0, {
          message: "Fee must not be less than 0.",
        }),
      isBaseCurrency: z
        .boolean({
          invalid_type_error: "IsBaseCurrency must be boolean",
        })
        .optional(),
      isConversionRestricted: z
        .boolean({
          invalid_type_error: "IsConversionRestricted must be boolean",
        })
        .optional(),
      allowedTargetCurrencies: z
        .array(
          z.string({
            invalid_type_error: "TargetCurrency must be string",
          }),
          {
            invalid_type_error: "AllowedTargetCurrencies must be array",
          }
        )
        .optional(),
    })
    .superRefine((values, ctx) => {
      if (values.isConversionRestricted) {
        if (!values.allowedTargetCurrencies) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["allowedTargetCurrencies"],
            message: "Allowed Target Currencies is required",
          });
        }
      }
    }),
});

type CreateRemitCurrencyRequest = z.infer<typeof createRemitCurrency>;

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
      rate: z
        .number({
          invalid_type_error: "Rate must be string",
        })
        .gt(0, {
          message: "Rate must be greater than 0.",
        })
        .optional(),
      countryCode: z
        .string({
          invalid_type_error: "CountryCode must be string",
        })
        .length(2, {
          message: "CountryCode must be of 2 characters long",
        })
        .optional(),
      fee: z
        .number({
          required_error: "Fee is required",
          invalid_type_error: "Fee must be number",
        })
        .gte(0, {
          message: "Fee must not be less than 0.",
        })
        .optional(),
      isBaseCurrency: z
        .boolean({
          invalid_type_error: "IsBaseCurrency must be boolean",
        })
        .optional(),
      isConversionRestricted: z
        .boolean({
          invalid_type_error: "IsConversionRestricted must be boolean",
        })
        .optional(),
      allowedTargetCurrencies: z
        .array(
          z.string({
            invalid_type_error: "TargetCurrency must be string",
          }),
          {
            invalid_type_error: "AllowedTargetCurrencies must be array",
          }
        )
        .optional(),
    })
    .superRefine((values, ctx) => {
      if (values.isConversionRestricted) {
        if (!values.allowedTargetCurrencies) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["allowedTargetCurrencies"],
            message: "Allowed Target Currencies is required",
          });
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
  updateRemitCurrency,
  type UpdateRemitCurrencyRequest,
  deleteRemitCurrency,
  type DeleteRemitCurrencyRequest,
};
