import { z } from "zod";

export const RESET_PASSWORD_MAX_LENGTH = 256;

export type ResetPasswordFieldError =
  | "newPasswordRequired"
  | "newPasswordTooLong"
  | "confirmPasswordRequired"
  | "confirmPasswordTooLong"
  | "passwordMismatch";

export const resetPasswordSchema = z
  .object({
    newPassword: z
      .string()
      .min(1, { message: "newPasswordRequired" })
      .max(RESET_PASSWORD_MAX_LENGTH, { message: "newPasswordTooLong" }),
    confirmPassword: z
      .string()
      .min(1, { message: "confirmPasswordRequired" })
      .max(RESET_PASSWORD_MAX_LENGTH, { message: "confirmPasswordTooLong" }),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "passwordMismatch",
    path: ["confirmPassword"],
  });

export type ResetPasswordSchemaInput = z.infer<typeof resetPasswordSchema>;
