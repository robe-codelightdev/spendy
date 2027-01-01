import { describe, expect, it } from "vitest";

import {
  LOGIN_EMAIL_MAX_LENGTH,
  LOGIN_PASSWORD_MAX_LENGTH,
  loginSchema,
} from "@/features/auth/presentation/login.schema";

describe("loginSchema", () => {
  it("trims the email and accepts valid credentials", () => {
    const result = loginSchema.safeParse({
      email: "  person@example.com  ",
      password: "secret-password",
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).toEqual({
        email: "person@example.com",
        password: "secret-password",
      });
    }
  });

  it("rejects an invalid email with the invalidEmail code", () => {
    const result = loginSchema.safeParse({
      email: "not-an-email",
      password: "secret-password",
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.path).toEqual(["email"]);
      expect(result.error.issues[0]?.message).toBe("invalidEmail");
    }
  });

  it("rejects an empty email with the emailRequired code", () => {
    const result = loginSchema.safeParse({
      email: "   ",
      password: "secret-password",
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.message).toBe("emailRequired");
    }
  });

  it("rejects an empty password with the passwordRequired code", () => {
    const result = loginSchema.safeParse({
      email: "person@example.com",
      password: "",
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.path).toEqual(["password"]);
      expect(result.error.issues[0]?.message).toBe("passwordRequired");
    }
  });

  it("rejects an email longer than the maximum length", () => {
    const email = `${"a".repeat(LOGIN_EMAIL_MAX_LENGTH)}@example.com`;
    const result = loginSchema.safeParse({
      email,
      password: "secret-password",
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.message).toBe("invalidEmail");
    }
  });

  it("rejects a password longer than the maximum length", () => {
    const result = loginSchema.safeParse({
      email: "person@example.com",
      password: "a".repeat(LOGIN_PASSWORD_MAX_LENGTH + 1),
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.path).toEqual(["password"]);
      expect(result.error.issues[0]?.message).toBe("passwordTooLong");
    }
  });
});
