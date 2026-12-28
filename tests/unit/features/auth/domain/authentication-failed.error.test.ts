import { describe, expect, it } from "vitest";

import { AuthenticationFailedError } from "@/features/auth/domain/authentication-failed.error";
import { DomainError } from "@/shared/domain/domain-error.error";

describe("AuthenticationFailedError", () => {
  it("creates a typed domain error with stable identity", () => {
    const error = new AuthenticationFailedError();

    expect(error).toBeInstanceOf(Error);
    expect(error).toBeInstanceOf(DomainError);
    expect(error).toBeInstanceOf(AuthenticationFailedError);
    expect(error.name).toBe("AuthenticationFailedError");
    expect(error.code).toBe("AUTHENTICATION_FAILED");
    expect(error.message).toBe("Authentication failed");
  });

  it("accepts a custom message", () => {
    const error = new AuthenticationFailedError("Invalid credentials");

    expect(error.message).toBe("Invalid credentials");
  });
});
