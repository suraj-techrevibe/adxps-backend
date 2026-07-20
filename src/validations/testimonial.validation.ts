import { z } from "zod";
import { isValidObjectId } from "mongoose";

import { TestimonialStatusEnum } from "../lib/enums";

const getTestimonials = z.object({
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
        z.nativeEnum(TestimonialStatusEnum, {
          message: "Status is invalid",
        }),
        z.array(
          z.nativeEnum(TestimonialStatusEnum, {
            message: "Status is invalid",
          })
        ),
      ])
      .optional(),
    siteScopes: z.union([z.string(), z.array(z.string())]).optional(),
    fiscalYear: z.union([z.string(), z.array(z.string())]).optional(),
  }),
});

type GetTestimonialsRequest = z.infer<typeof getTestimonials>;

const getTestimonial = z.object({
  params: z.object({
    testimonialId: z.string().refine(
      (val) => {
        return isValidObjectId(val);
      },
      {
        message: "Testimonial id is invalid",
      }
    ),
  }),
});

type GetTestimonialRequest = z.infer<typeof getTestimonial>;

const getPublicTestimonials = z.object({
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
    siteScopes: z.union([z.string(), z.array(z.string())]).optional(),
  }),
});

type GetPublicTestimonialsRequest = z.infer<typeof getPublicTestimonials>;

const getPublicTestimonial = z.object({
  params: z.object({
    testimonialId: z.string().refine(
      (val) => {
        return isValidObjectId(val);
      },
      {
        message: "Testimonial id is invalid",
      }
    ),
  }),
});

type GetPublicTestimonialRequest = z.infer<typeof getPublicTestimonial>;

const createTestimonial = z.object({
  body: z.object({
    quote: z
      .string({
        required_error: "Quote is required",
        invalid_type_error: "Quote must be string",
      })
      .min(25, {
        message: "Quote must be at least 25 characters long",
      }),
    rating: z
      .number({
        required_error: "Rating is required",
        invalid_type_error: "Rating must be number",
      })
      .int({
        message: "Rating must be whole number",
      })
      .gte(1, {
        message: "Rating must be greater than 0",
      })
      .lte(5, {
        message: "Rating must not be greater than 5",
      }),
    user: z.object(
      {
        name: z
          .string({
            required_error: "User name is required",
            invalid_type_error: "User name must be string",
          })
          .nonempty({
            message: "User name must not be empty",
          }),
        tagline: z
          .string({
            required_error: "User tagline is required",
            invalid_type_error: "User tagline must be string",
          })
          .nonempty({
            message: "User tagline must not be empty",
          }),
        avatar: z
          .string({
            required_error: "User avatar is required",
            invalid_type_error: "User avatar must be string",
          })
          .url({
            message: "User avatar must be url",
          }),
      },
      {
        required_error: "User detail is required",
        invalid_type_error: "User detail must be object",
      }
    ),
    siteScopes: z
      .array(
        z
          .string({
            invalid_type_error: "Site scope must be string",
          })
          .nonempty({
            message: "Site scope must not be empty",
          }),
        {
          required_error: "Site scopes is required",
          invalid_type_error: "Site scopes must be array",
        }
      )
      .min(1, {
        message: "Site scopes must contain at least one item",
      }),
    order: z
      .number({
        required_error: "Order is required",
        invalid_type_error: "Order must be number",
      })
      .int({
        message: "Order must be whole number",
      }),
  }),
});

type CreateTestimonialRequest = z.infer<typeof createTestimonial>;

const updateTestimonial = z.object({
  params: z.object({
    testimonialId: z.string().refine(
      (val) => {
        return isValidObjectId(val);
      },
      {
        message: "Testimonial id is invalid",
      }
    ),
  }),
  body: z.object({
    quote: z
      .string({
        invalid_type_error: "Quote must be string",
      })
      .min(25, {
        message: "Quote must be at least 25 characters long",
      })
      .optional(),
    rating: z
      .number({
        invalid_type_error: "Rating must be number",
      })
      .int({
        message: "Rating must be whole number",
      })
      .gte(1, {
        message: "Rating must be greater than 0",
      })
      .lte(5, {
        message: "Rating must not be greater than 5",
      })
      .optional(),
    user: z
      .object(
        {
          name: z
            .string({
              required_error: "User name is required",
              invalid_type_error: "User name must be string",
            })
            .nonempty({
              message: "User name must not be empty",
            }),
          tagline: z
            .string({
              required_error: "User tagline is required",
              invalid_type_error: "User tagline must be string",
            })
            .nonempty({
              message: "User tagline must not be empty",
            }),
          avatar: z
            .string({
              required_error: "User avatar is required",
              invalid_type_error: "User avatar must be string",
            })
            .url({
              message: "User avatar must be url",
            }),
        },
        {
          invalid_type_error: "User detail must be object",
        }
      )
      .optional(),
    siteScopes: z
      .array(
        z
          .string({
            invalid_type_error: "Site scope must be string",
          })
          .nonempty({
            message: "Site scope must not be empty",
          }),
        {
          invalid_type_error: "Site scopes must be array",
        }
      )
      .min(1, {
        message: "Site scopes must contain at least one item",
      })
      .optional(),
    order: z
      .number({
        required_error: "Order is required",
        invalid_type_error: "Order must be number",
      })
      .int({
        message: "Order must be whole number",
      })
      .optional(),
  }),
});

type UpdateTestimonialRequest = z.infer<typeof updateTestimonial>;

const changeTestimonialStatus = z.object({
  params: z.object({
    testimonialId: z.string().refine(
      (val) => {
        return isValidObjectId(val);
      },
      {
        message: "Testimonial id is invalid",
      }
    ),
  }),
  body: z.object({
    status: z.nativeEnum(TestimonialStatusEnum, {
      message: "Status is invalid",
    }),
  }),
});

type ChangeTestimonialStatusRequest = z.infer<typeof changeTestimonialStatus>;

const deleteTestimonialById = z.object({
  params: z.object({
    testimonialId: z.string().refine((val) => isValidObjectId(val), {
      message: "TestimonialId is invalid",
    }),
  }),
});

type DeleteTestimonialByIdRequest = z.infer<typeof deleteTestimonialById>;

export {
  getTestimonials,
  type GetTestimonialRequest,
  getTestimonial,
  type GetTestimonialsRequest,
  getPublicTestimonials,
  type GetPublicTestimonialRequest,
  getPublicTestimonial,
  type GetPublicTestimonialsRequest,
  createTestimonial,
  type CreateTestimonialRequest,
  updateTestimonial,
  type UpdateTestimonialRequest,
  changeTestimonialStatus,
  type ChangeTestimonialStatusRequest,
  deleteTestimonialById,
  type DeleteTestimonialByIdRequest,
};
