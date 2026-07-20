import z from "zod";

import {
  CareerStatusEnum,
  EmploymentTypeEnum,
  ExperienceLevelEnum,
  WorkSettingEnum,
} from "../lib/enums";
import { isValidObjectId } from "mongoose";

const createCareer = z.object({
  body: z.object({
    title: z
      .string({
        required_error: "Title is required",
        invalid_type_error: "Title must be string",
      })
      .nonempty({
        message: "Title must not be empty",
      }),
    summary: z
      .string({
        required_error: "Summary is required",
        invalid_type_error: "Summary must be string",
      })
      .nonempty({
        message: "Summary must not be empty",
      })
      .min(25, {
        message: "Summary must be at least 25 characters long",
      }),
    department: z
      .string({
        required_error: "Department is required",
        invalid_type_error: "Department must be string",
      })
      .nonempty({
        message: "Department must not be empty",
      }),
    employmentType: z.nativeEnum(EmploymentTypeEnum, {
      required_error: "Employment type is required",
      invalid_type_error: "Employment type is invalid",
    }),
    experienceLevel: z.nativeEnum(ExperienceLevelEnum, {
      required_error: "Experience level is required",
      invalid_type_error: "Experience level is invalid",
    }),
    workSetting: z.nativeEnum(WorkSettingEnum, {
      required_error: "Work setting is required",
      invalid_type_error: "Work setting is invalid",
    }),
    location: z
      .string({
        invalid_type_error: "Location must be string",
      })
      .nonempty({
        message: "Location must not be empty",
      })
      .optional(),
    salary: z.object(
      {
        min: z
          .number({
            invalid_type_error: "Minimum salary must be number",
          })
          .nullable()
          .optional(),
        max: z
          .number({
            invalid_type_error: "Maximum salary must be number",
          })
          .nullable()
          .optional(),
        currency: z
          .string({
            invalid_type_error: "Currency of salary must be string",
          })
          .length(3, {
            message: "Currency must be 3 characters long",
          })
          .nullable()
          .optional(),
        isNegotiable: z.boolean({
          required_error: "IsNegotiable is required",
          invalid_type_error: "IsNegotiable must be boolean",
        }),
      },
      {
        required_error: "Salary is requied",
        invalid_type_error: "Salary must be object",
      }
    ),
    numberOfCandidate: z
      .number({
        required_error: "Number of candidate is required",
        invalid_type_error: "Number of candidate must be number",
      })
      .gt(0, {
        message: "Number of candidate must be greater than 0",
      }),
    description: z
      .string({
        required_error: "Description is required",
        invalid_type_error: "Description must be string",
      })
      .nonempty({
        message: "Description must not be empty",
      })
      .min(25, {
        message: "Description must be at least 25 characters long",
      }),
    qualifications: z
      .string({
        required_error: "Qualifications is required",
        invalid_type_error: "Qualifications must be string",
      })
      .nonempty({
        message: "Qualifications must not be empty",
      })
      .min(25, {
        message: "Qualifications must be at least 25 characters long",
      }),
    responsibilities: z
      .string({
        required_error: "Responsibilities is required",
        invalid_type_error: "Responsibilities must be string",
      })
      .nonempty({
        message: "Responsibilities must not be empty",
      })
      .min(25, {
        message: "Responsibilities must be at least 25 characters long",
      }),
    deadline: z
      .string({
        required_error: "Dealine is required",
        invalid_type_error: "Dealine must be string",
      })
      .trim()
      .datetime({
        message: "Dealine is invalid",
      }),
  }),
});

type CreateCareerRequest = z.infer<typeof createCareer>;

const getCareers = z.object({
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
    department: z.union([z.string(), z.array(z.string())]).optional(),
    status: z
      .union([
        z.nativeEnum(CareerStatusEnum, {
          invalid_type_error: "Status is invalid",
        }),
        z.array(
          z.nativeEnum(CareerStatusEnum, {
            invalid_type_error: "Status is invalid",
          })
        ),
      ])
      .optional(),
    fiscalYear: z.union([z.string(), z.array(z.string())]).optional(),
  }),
});

type GetCareersRequest = z.infer<typeof getCareers>;

const getCareerById = z.object({
  params: z.object({
    careerId: z.string().refine(
      (val) => {
        return isValidObjectId(val);
      },
      {
        message: "Career id is invalid",
      }
    ),
  }),
});

type GetCareerByIdRequest = z.infer<typeof getCareerById>;

const updateCareerById = z.object({
  params: z.object({
    careerId: z.string().refine(
      (val) => {
        return isValidObjectId(val);
      },
      {
        message: "CareerId is invalid",
      }
    ),
  }),
  body: z.object({
    title: z
      .string({
        invalid_type_error: "Title must be string",
      })
      .nonempty({
        message: "Title must not be empty",
      })
      .optional(),
    summary: z
      .string({
        invalid_type_error: "Summary must be string",
      })
      .nonempty({
        message: "Summary must not be empty",
      })
      .min(25, {
        message: "Summary must be at least 25 characters long",
      })
      .optional(),
    department: z
      .string({
        invalid_type_error: "Department must be string",
      })
      .nonempty({
        message: "Department must not be empty",
      })
      .optional(),
    employmentType: z
      .nativeEnum(EmploymentTypeEnum, {
        invalid_type_error: "Employment type is invalid",
      })
      .optional(),
    experienceLevel: z
      .nativeEnum(ExperienceLevelEnum, {
        invalid_type_error: "Experience level is invalid",
      })
      .optional(),
    workSetting: z
      .nativeEnum(WorkSettingEnum, {
        invalid_type_error: "Work setting is invalid",
      })
      .optional(),
    location: z
      .string({
        invalid_type_error: "Location must be string",
      })
      .nonempty({
        message: "Location must not be empty",
      })
      .optional(),
    salary: z
      .object(
        {
          min: z
            .number({
              invalid_type_error: "Minimum salary must be number",
            })
            .nullable()
            .optional(),
          max: z
            .number({
              invalid_type_error: "Maximum salary must be number",
            })
            .nullable()
            .optional(),
          currency: z
            .string({
              invalid_type_error: "Currency of salary must be string",
            })
            .length(3, {
              message: "Currency must be 3 characters long",
            })
            .nullable()
            .optional(),
          isNegotiable: z.boolean({
            required_error: "IsNegotiable is required",
            invalid_type_error: "IsNegotiable must be boolean",
          }),
        },
        {
          invalid_type_error: "Salary must be object",
        }
      )
      .optional(),
    numberOfCandidate: z
      .number({
        invalid_type_error: "Number of candidate must be number",
      })
      .gt(0, {
        message: "Number of candidate must be greater than 0",
      })
      .optional(),
    description: z
      .string({
        invalid_type_error: "Description must be string",
      })
      .nonempty({
        message: "Description must not be empty",
      })
      .min(25, {
        message: "Description must be at least 25 characters long",
      })
      .optional(),
    qualifications: z
      .string({
        invalid_type_error: "Qualifications must be string",
      })
      .nonempty({
        message: "Qualifications must not be empty",
      })
      .min(25, {
        message: "Qualifications must be at least 25 characters long",
      })
      .optional(),
    responsibilities: z
      .string({
        invalid_type_error: "Responsibilities must be string",
      })
      .nonempty({
        message: "Responsibilities must not be empty",
      })
      .min(25, {
        message: "Responsibilities must be at least 25 characters long",
      })
      .optional(),
    deadline: z
      .string({
        invalid_type_error: "Dealine must be string",
      })
      .trim()
      .datetime({
        message: "Dealine is invalid",
      })
      .optional(),
  }),
});

type UpdateCareerByIdRequest = z.infer<typeof updateCareerById>;

const changeCareerStatusById = z.object({
  params: z.object({
    careerId: z.string().refine(
      (val) => {
        return isValidObjectId(val);
      },
      {
        message: "CareerId is invalid",
      }
    ),
  }),
  body: z.object({
    status: z.nativeEnum(CareerStatusEnum, {
      message: "Status is invalid",
    }),
  }),
});

type ChangeCareerStatusByIdRequest = z.infer<typeof changeCareerStatusById>;

const getPublicCareers = z.object({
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
    department: z.union([z.string(), z.array(z.string())]).optional(),
  }),
});

type GetPublicCareersRequest = z.infer<typeof getPublicCareers>;

const getPublicCareerBySlug = z.object({
  params: z.object({
    careerSlug: z.string(),
  }),
});

type GetPublicCareerBySlugRequest = z.infer<typeof getPublicCareerBySlug>;

const deleteCareerById = z.object({
  params: z.object({
    careerId: z.string().refine((val) => isValidObjectId(val), {
      message: "CareerId is invalid",
    }),
  }),
});

type DeleteCareerByIdRequest = z.infer<typeof deleteCareerById>;

export {
  createCareer,
  type CreateCareerRequest,
  getCareers,
  type GetCareersRequest,
  getCareerById,
  type GetCareerByIdRequest,
  updateCareerById,
  type UpdateCareerByIdRequest,
  changeCareerStatusById,
  type ChangeCareerStatusByIdRequest,
  getPublicCareers,
  type GetPublicCareersRequest,
  getPublicCareerBySlug,
  type GetPublicCareerBySlugRequest,
  deleteCareerById,
  type DeleteCareerByIdRequest,
};
