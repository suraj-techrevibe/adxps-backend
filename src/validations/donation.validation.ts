import { z } from "zod";

const createDonationCheckout = z.object({
  params: z.object({
    eventSlug: z.string(),
  }),
  body: z.object({
    amount: z
      .number({
        required_error: "Amount is required",
        invalid_type_error: "Amount must be a number",
      })
      .positive({
        message: "Amount must be greater than 0",
      }),
    currency: z
      .string({
        required_error: "Currency is required",
        invalid_type_error: "Currency must be string",
      })
      .trim()
      .length(3, {
        message: "Currency must be of 3 characters long",
      }),
    donor: z
      .object({
        name: z
          .string({
            invalid_type_error: "Donor name must be string",
          })
          .trim()
          .optional(),
        email: z
          .string({
            invalid_type_error: "Donor email must be string",
          })
          .trim()
          .email({
            message: "Donor email is invalid",
          })
          .optional(),
        phone: z
          .string({
            invalid_type_error: "Donor phone must be string",
          })
          .trim()
          .optional(),
      })
      .optional(),
    message: z
      .string({
        invalid_type_error: "Message must be string",
      })
      .trim()
      .optional(),
    ticketVariant: z
      .string({
        invalid_type_error: "Ticket variant must be string",
      })
      .trim()
      .optional(),
  }),
});

type CreateDonationCheckoutRequest = z.infer<typeof createDonationCheckout>;

const getDonations = z.object({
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
    keywords: z.string().optional(),
    eventSlug: z.string().optional(),
  }),
});

type GetDonationsRequest = z.infer<typeof getDonations>;

export {
  createDonationCheckout,
  type CreateDonationCheckoutRequest,
  getDonations,
  type GetDonationsRequest,
};
