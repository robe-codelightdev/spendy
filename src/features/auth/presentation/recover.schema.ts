import { z } from "zod";

export const RECOVER_EMAIL_MAX_LENGTH = 254;

export type RecoverFieldError = "emailRequired" | "invalidEmail";

export const recoverSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, { message: "emailRequired" })
    .max(RECOVER_EMAIL_MAX_LENGTH, { message: "invalidEmail" })
    .pipe(z.email({ message: "invalidEmail" })),
});

export type RecoverSchemaInput = z.infer<typeof recoverSchema>;
