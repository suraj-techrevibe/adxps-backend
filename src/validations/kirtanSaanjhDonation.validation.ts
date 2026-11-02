import { z } from "zod";
import { isValidObjectId } from "mongoose";

const createKirtanSaanjhDonationCheckout = z.object({
  body: z.object({
    amount: z
      .number({ message: "Amount is required" })
      .positive({ message: "Amount must be positive" }),
    currency: z
      .string({ message: "Currency is required" })
      .trim()
      .default("AUD"),
    donorName: z
      .string()
      .trim()
      .optional(),
    donorEmail: z
      .string()
      .email({ message: "Donor email is invalid" })
      .optional()
      .or(z.literal("")),
  }),
});

type CreateKirtanSaanjhDonationCheckoutRequest = z.infer<
  typeof createKirtanSaanjhDonationCheckout
>;

const getKirtanSaanjhDonations = z.object({
  query: z.object({
    limit: z.coerce.number().optional(),
    page: z.coerce.number().optional(),
    sortBy: z.string().optional(),
    payment_status: z.union([z.string(), z.array(z.string())]).optional(),
    fiscalYear: z.union([z.string(), z.array(z.string())]).optional(),
  }),
});

type GetKirtanSaanjhDonationsRequest = z.infer<
  typeof getKirtanSaanjhDonations
>;

const getKirtanSaanjhDonationById = z.object({
  params: z.object({
    donationId: z.string().refine(
      (val) => isValidObjectId(val),
      { message: "Contribution id is invalid" }
    ),
  }),
});

type GetKirtanSaanjhDonationByIdRequest = z.infer<
  typeof getKirtanSaanjhDonationById
>;

const deleteKirtanSaanjhDonationById = z.object({
  params: z.object({
    donationId: z.string().refine((val) => isValidObjectId(val), {
      message: "DonationId is invalid",
    }),
  }),
});

type DeleteKirtanSaanjhDonationByIdRequest = z.infer<typeof deleteKirtanSaanjhDonationById>;

export {
  createKirtanSaanjhDonationCheckout,
  type CreateKirtanSaanjhDonationCheckoutRequest,
  getKirtanSaanjhDonations,
  type GetKirtanSaanjhDonationsRequest,
  getKirtanSaanjhDonationById,
  type GetKirtanSaanjhDonationByIdRequest,
  deleteKirtanSaanjhDonationById,
  type DeleteKirtanSaanjhDonationByIdRequest,
};
