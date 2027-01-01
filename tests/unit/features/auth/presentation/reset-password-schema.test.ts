import { describe, expect, it } from "vitest";

import {
  RESET_PASSWORD_MAX_LENGTH,
  resetPasswordSchema,
} from "@/features/auth/presentation/reset-password.schema";

describe("resetPasswordSchema", () => {
  it("accepts matching non-empty passwords", () => {
    const result = resetPasswordSchema.safeParse({
      newPassword: "new-secret",
      confirmPassword: "new-secret",
    });

    expect(result.success).toBe(true);
  });

  it("accepts any non-empty password within the length limit without strength rules", () => {
    const result = resetPasswordSchema.safeParse({
      newPassword: "a",
      confirmPassword: "a",
    });

    expect(result.success).toBe(true);
  });

  it("does not trim passwords before comparing or returning them", () => {
    const result = resetPasswordSchema.safeParse({
      newPassword: "  secret  ",
      confirmPassword: "  secret  ",
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.newPassword).toBe("  secret  ");
      expect(result.data.confirmPassword).toBe("  secret  ");
    }
  });

  it("rejects missing passwords with required codes", () => {
    const result = resetPasswordSchema.safeParse({
      newPassword: "",
      confirmPassword: "",
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues).toContainEqual(
        expect.objectContaining({
          path: ["newPassword"],
          message: "newPasswordRequired",
        }),
      );
      expect(result.error.issues).toContainEqual(
        expect.objectContaining({
          path: ["confirmPassword"],
          message: "confirmPasswordRequired",
        }),
      );
    }
  });

  it("rejects passwords longer than the maximum length", () => {
    const password = "a".repeat(RESET_PASSWORD_MAX_LENGTH + 1);

    const result = resetPasswordSchema.safeParse({
      newPassword: password,
      confirmPassword: password,
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues).toContainEqual(
        expect.objectContaining({
          path: ["newPassword"],
          message: "newPasswordTooLong",
        }),
      );
      expect(result.error.issues).toContainEqual(
        expect.objectContaining({
          path: ["confirmPassword"],
          message: "confirmPasswordTooLong",
        }),
      );
    }
  });

  it("rejects mismatched passwords on the confirmation field", () => {
    const result = resetPasswordSchema.safeParse({
      newPassword: "new-secret",
      confirmPassword: "other-secret",
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues).toContainEqual(
        expect.objectContaining({
          path: ["confirmPassword"],
          message: "passwordMismatch",
        }),
      );
    }
  });
});
