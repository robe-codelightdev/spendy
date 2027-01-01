import { z } from "zod";

export const LOGIN_EMAIL_MAX_LENGTH = 254;
export const LOGIN_PASSWORD_MAX_LENGTH = 256;

export type LoginFieldError =
  | "emailRequired"
  | "invalidEmail"
  | "passwordRequired"
  | "passwordTooLong";

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, { message: "emailRequired" })
    .max(LOGIN_EMAIL_MAX_LENGTH, { message: "invalidEmail" })
    .pipe(z.email({ message: "invalidEmail" })),
  password: z
    .string()
    .min(1, { message: "passwordRequired" })
    .max(LOGIN_PASSWORD_MAX_LENGTH, { message: "passwordTooLong" }),
});

export type LoginSchemaInput = z.infer<typeof loginSchema>;
