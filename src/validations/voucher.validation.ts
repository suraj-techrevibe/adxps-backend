import { z } from "zod";
import mongoose from "mongoose";

import { VoucherStatusEnum } from "../lib/enums";

const convertLoyaltyPointsToVoucher = z.object({
  body: z.object({
    points: z
      .number({
        message: "Points must be number",
      })
      .int({
        message: "Points must be a whole number",
      })
      .gte(75, {
        message: "Points must not be less than 75",
      })
      .refine((value) => value % 15 === 0, {
        message: "Points must be in multiples of 15",
      }),
  }),
});

type ConvertLoyaltyPointsToVoucherRequest = z.infer<
  typeof convertLoyaltyPointsToVoucher
>;

const getVouchers = z.object({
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
    code: z.string().optional(),
    status: z
      .union([
        z.nativeEnum(VoucherStatusEnum, {
          message: "Status is invalid",
        }),
        z.array(
          z.nativeEnum(VoucherStatusEnum, {
            message: "Status is invalid",
          })
        ),
      ])
      .optional(),
    fiscalYear: z.union([z.string(), z.array(z.string())]).optional(),
  }),
});

type GetVouchersRequest = z.infer<typeof getVouchers>;

const getVoucherById = z.object({
  params: z.object({
    voucherId: z.string().refine(
      (val) => {
        return mongoose.isValidObjectId(val);
      },
      {
        message: "Voucher id is invalid",
      }
    ),
  }),
});

type GetVoucherByIdRequest = z.infer<typeof getVoucherById>;

const changeVoucherStatusById = z.object({
  params: z.object({
    voucherId: z.string().refine(
      (val) => {
        return mongoose.isValidObjectId(val);
      },
      {
        message: "Voucher id is invalid",
      }
    ),
  }),
  body: z.object({
    status: z.nativeEnum(VoucherStatusEnum, {
      message: "Status is invalid",
    }),
  }),
});

type ChangeVoucherStatusByIdRequest = z.infer<typeof changeVoucherStatusById>;

const getMyVouchers = z.object({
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
    status: z
      .union([
        z.nativeEnum(VoucherStatusEnum, {
          message: "Status is invalid",
        }),
        z.array(
          z.nativeEnum(VoucherStatusEnum, {
            message: "Status is invalid",
          })
        ),
      ])
      .optional(),
  }),
});

type GetMyVouchersRequest = z.infer<typeof getMyVouchers>;

const deleteVoucherById = z.object({
  params: z.object({
    voucherId: z.string().refine((val) => mongoose.isValidObjectId(val), {
      message: "VoucherId is invalid",
    }),
  }),
});

type DeleteVoucherByIdRequest = z.infer<typeof deleteVoucherById>;

export {
  convertLoyaltyPointsToVoucher,
  type ConvertLoyaltyPointsToVoucherRequest,
  getVouchers,
  type GetVouchersRequest,
  getVoucherById,
  type GetVoucherByIdRequest,
  changeVoucherStatusById,
  type ChangeVoucherStatusByIdRequest,
  getMyVouchers,
  type GetMyVouchersRequest,
  deleteVoucherById,
  type DeleteVoucherByIdRequest,
};
