import { describe, expect, it } from "vitest";

import { AuthUser } from "@/features/auth/domain/auth-user.entity";
import { InvalidAuthUserError } from "@/features/auth/domain/invalid-auth-user.error";
import { DomainError } from "@/shared/domain/domain-error.error";
import { isErr, isOk } from "@/shared/domain/result";

const VALID_ID = "550e8400-e29b-41d4-a716-446655440000";

describe("AuthUser", () => {
  it("creates a valid authenticated user", () => {
    const result = AuthUser.create({
      id: VALID_ID,
      email: "person@example.com",
    });

    expect(isOk(result)).toBe(true);
    if (isOk(result)) {
      expect(result.value.id).toBe(VALID_ID);
      expect(result.value.email).toBe("person@example.com");
    }
  });

  it("trims the email before validation", () => {
    const result = AuthUser.create({
      id: VALID_ID,
      email: "  person@example.com  ",
    });

    expect(isOk(result)).toBe(true);
    if (isOk(result)) {
      expect(result.value.email).toBe("person@example.com");
    }
  });

  it("rejects an empty identifier", () => {
    const result = AuthUser.create({ id: "", email: "person@example.com" });

    expect(isErr(result)).toBe(true);
    if (isErr(result)) {
      expect(result.error).toBeInstanceOf(InvalidAuthUserError);
      expect(result.error).toBeInstanceOf(DomainError);
      expect(result.error).toBeInstanceOf(Error);
      expect(result.error.name).toBe("InvalidAuthUserError");
      expect(result.error.code).toBe("INVALID_AUTH_USER");
      expect(result.error.message).toBe("User id must be a valid UUID");
    }
  });

  it("rejects a non-uuid identifier", () => {
    const result = AuthUser.create({ id: "not-a-uuid", email: "person@example.com" });

    expect(isErr(result)).toBe(true);
    if (isErr(result)) {
      expect(result.error.code).toBe("INVALID_AUTH_USER");
    }
  });

  it("rejects an invalid email", () => {
    const result = AuthUser.create({ id: VALID_ID, email: "not-an-email" });

    expect(isErr(result)).toBe(true);
    if (isErr(result)) {
      expect(result.error).toBeInstanceOf(InvalidAuthUserError);
      expect(result.error.name).toBe("InvalidAuthUserError");
      expect(result.error.code).toBe("INVALID_AUTH_USER");
      expect(result.error.message).toBe("Email must be a valid email address");
    }
  });

  it("rejects an empty email", () => {
    const result = AuthUser.create({ id: VALID_ID, email: "   " });

    expect(isErr(result)).toBe(true);
  });
});
