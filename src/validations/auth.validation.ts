import { z } from "zod";
import { isValidPhoneNumber } from "libphonenumber-js";
import {
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
} from "../utils/password";

const passwordSpecialCharacterRegex = /[^A-Za-z0-9]/;

const passwordSchema = z
  .string({
    required_error: "Password is required",
    invalid_type_error: "Password must be string",
  })
  .min(PASSWORD_MIN_LENGTH, {
    message: "Password must be between 8 and 20 characters long",
  })
  .max(PASSWORD_MAX_LENGTH, {
    message: "Password must be between 8 and 20 characters long",
  })
  .regex(/(?=.*[A-Z])/, {
    message: "Password must include at least one uppercase letter",
  })
  .regex(/(?=.*[a-z])/, {
    message: "Password must include at least one lowercase letter",
  })
  .regex(/(?=.*\d)/, {
    message: "Password must include at least one numeric digit",
  })
  .regex(passwordSpecialCharacterRegex, {
    message: "Password must include at least one special character",
  });

const signupUser = z.object({
  body: z.object({
    email: z
      .string({
        required_error: "Email is required",
        invalid_type_error: "Email must be string",
      })
      .email({
        message: "Email is invalid",
      }),
    phone: z
      .string({
        required_error: "Phone is required",
        invalid_type_error: "Phone must be string",
      })
      .nonempty({
        message: "Phone must not be empty",
      })
      .refine((value) => isValidPhoneNumber(value), {
        message: "Phone is invalid",
      }),
    name: z
      .string({
        required_error: "Name is required",
        invalid_type_error: "Name must be string",
      })
      .trim()
      .min(2, {
        message: "Name must be at least 2 characters",
      }),
    referralCode: z
      .string({
        invalid_type_error: "Referral code must be string",
      })
      .trim()
      .transform((value) => value.toUpperCase())
      .optional(),
    password: passwordSchema,
    agentReferralId: z.string().optional(),
    agentReferralToken: z.string().optional(),
  }),
});

type SignupUserRequest = z.infer<typeof signupUser>;

const sendAccountVerificationCode = z.object({
  body: z.object({
    email: z
      .string({
        required_error: "Email is required",
        invalid_type_error: "Email must be string",
      })
      .email({
        message: "Email is invalid",
      }),
  }),
});

type SendAccountVerificationCodeRequest = z.infer<
  typeof sendAccountVerificationCode
>;

const verifyAccount = z.object({
  body: z.object({
    email: z
      .string({
        required_error: "Email is required",
        invalid_type_error: "Email must be string",
      })
      .email({
        message: "Email is invalid",
      }),
    code: z
      .string({
        required_error: "OTP code is required",
        invalid_type_error: "OTP code must be string",
      })
      .length(6, {
        message: "OTP code must be 6 characters long",
      }),
    referralCode: z
      .string({
        invalid_type_error: "Referral code must be string",
      })
      .trim()
      .transform((value) => value.toUpperCase())
      .optional(),
  }),
});

type VerifyAccountRequest = z.infer<typeof verifyAccount>;

const loginUser = z.object({
  body: z.object({
    email: z
      .string({
        required_error: "Email is required",
        invalid_type_error: "Email must be string",
      })
      .email({
        message: "Invalid email",
      }),
    password: passwordSchema,
  }),
});

type LoginUserRequest = z.infer<typeof loginUser>;

const forgotPassword = z.object({
  body: z.object({
    email: z
      .string({
        required_error: "Email is required",
        invalid_type_error: "Email must be string",
      })
      .email({
        message: "Invalid email",
      }),
  }),
});

type ForgotPasswordRequest = z.infer<typeof forgotPassword>;

const resetPassword = z.object({
  body: z.object({
    email: z
      .string({
        required_error: "Email is required",
        invalid_type_error: "Email must be string",
      })
      .email({
        message: "Invalid email",
      }),
    code: z
      .string({
        required_error: "OTP code is required",
        invalid_type_error: "OTP code must be string",
      })
      .length(6, {
        message: "OTP code must be 6 characters long",
      }),
    password: passwordSchema,
  }),
});

type ResetPasswordRequest = z.infer<typeof resetPassword>;

const changePassword = z.object({
  body: z.object({
    currentPassword: z
      .string({
        required_error: "Current password is required",
        invalid_type_error: "Current password must be string",
      }),
    newPassword: passwordSchema,
  }),
});

type ChangePasswordRequest = z.infer<typeof changePassword>;

// const refreshToken = z.object({
//   body: z.object({
//     refreshToken: z.string({
//       message: "Refresh Token is required",
//     }),
//   }),
// });

// type RefreshTokenRequest = z.infer<typeof refreshToken>;

// const logoutUser = z.object({
//   body: z.object({
//     refreshToken: z.string({
//       message: "Refresh Token is required",
//     }),
//   }),
// });

// type LogoutUserRequest = z.infer<typeof logoutUser>;

export {
  signupUser,
  type SignupUserRequest,
  sendAccountVerificationCode,
  type SendAccountVerificationCodeRequest,
  verifyAccount,
  type VerifyAccountRequest,
  loginUser,
  type LoginUserRequest,
  forgotPassword,
  type ForgotPasswordRequest,
  resetPassword,
  type ResetPasswordRequest,
  changePassword,
  type ChangePasswordRequest,
  // refreshToken,
  // type RefreshTokenRequest,
  // logoutUser,
  // type LogoutUserRequest,
};
