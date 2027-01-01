import { describe, expect, it } from "vitest";

import {
  RECOVER_EMAIL_MAX_LENGTH,
  recoverSchema,
} from "@/features/auth/presentation/recover.schema";

describe("recoverSchema", () => {
  it("trims the email and accepts valid input", () => {
    const result = recoverSchema.safeParse({ email: "  person@example.com  " });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).toEqual({ email: "person@example.com" });
    }
  });

  it("rejects an invalid email with the invalidEmail code", () => {
    const result = recoverSchema.safeParse({ email: "not-an-email" });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.path).toEqual(["email"]);
      expect(result.error.issues[0]?.message).toBe("invalidEmail");
    }
  });

  it("rejects an empty email with the emailRequired code", () => {
    const result = recoverSchema.safeParse({ email: "   " });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.message).toBe("emailRequired");
    }
  });

  it("rejects an email longer than the maximum length", () => {
    const email = `${"a".repeat(RECOVER_EMAIL_MAX_LENGTH)}@example.com`;

    const result = recoverSchema.safeParse({ email });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.message).toBe("invalidEmail");
    }
  });
});
