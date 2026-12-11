
import { z } from "zod";

/**
 * Shared password validation.
 * Minimum 12 characters, including uppercase, lowercase,
 * a number, and a special character.
 */
export const strongPasswordSchema = z
  .string()
  .min(12, "Password must contain at least 12 characters.")
  .regex(/[a-z]/, "Password must contain at least one lowercase letter.")
  .regex(/[A-Z]/, "Password must contain at least one uppercase letter.")
  .regex(/[0-9]/, "Password must contain at least one number.")
  .regex(
    /[^A-Za-z0-9]/,
    "Password must contain at least one special character.",
  );

/**
 * Login
 */
export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Email address is required.")
    .email("Enter a valid email address.")
    .max(255, "Email address must not exceed 255 characters."),

  password: z
    .string()
    .min(1, "Password is required.")
    .max(255, "Password must not exceed 255 characters."),

  device_name: z
    .string()
    .trim()
    .max(100, "Device name must not exceed 100 characters.")
    .optional(),
});

/**
 * Forgot password
 */
export const forgotPasswordSchema = z.object({
  phone_number: z
    .string()
    .trim()
    .min(1, "Phone number is required.")
    .regex(
      /^\+?[0-9]{9,19}$/,
      "Enter a valid phone number.",
    )
    .max(20, "Phone number must not exceed 20 characters."),
});

/**
 * Verify password reset OTP
 */
export const verifyPasswordResetOtpSchema = z.object({
  phone_number: z
    .string()
    .trim()
    .min(1, "Phone number is required.")
    .regex(
      /^\+?[0-9]{9,19}$/,
      "Enter a valid phone number.",
    )
    .max(20, "Phone number must not exceed 20 characters."),

  otp: z
    .string()
    .trim()
    .length(6, "OTP must contain exactly 6 digits.")
    .regex(/^[0-9]{6}$/, "OTP must contain only numbers."),
});

/**
 * Reset password
 */
export const resetPasswordSchema = z
  .object({
    reset_token: z
      .string()
      .trim()
      .min(1, "Password reset token is required."),

    password: strongPasswordSchema,

    password_confirmation: z
      .string()
      .min(1, "Please confirm your new password."),
  })
  .refine(
    (data) => data.password === data.password_confirmation,
    {
      message: "Password confirmation does not match.",
      path: ["password_confirmation"],
    },
  );

/**
 * Change password
 */
export const changePasswordSchema = z
  .object({
    current_password: z
      .string()
      .min(1, "Current password is required."),

    password: strongPasswordSchema,

    password_confirmation: z
      .string()
      .min(1, "Please confirm your new password."),
  })
  .refine(
    (data) => data.password !== data.current_password,
    {
      message: "New password must be different from the current password.",
      path: ["password"],
    },
  )
  .refine(
    (data) => data.password === data.password_confirmation,
    {
      message: "Password confirmation does not match.",
      path: ["password_confirmation"],
    },
  );

/**
 * TypeScript types inferred from Zod schemas.
 */
export type LoginFormValues = z.infer<typeof loginSchema>;

export type ForgotPasswordFormValues = z.infer<
  typeof forgotPasswordSchema
>;

export type VerifyPasswordResetOtpFormValues = z.infer<
  typeof verifyPasswordResetOtpSchema
>;

export type ResetPasswordFormValues = z.infer<
  typeof resetPasswordSchema
>;

export type ChangePasswordFormValues = z.infer<
  typeof changePasswordSchema
>;

