import { describe, expect, it } from "vitest";

import { AuthenticationFailedError } from "@/features/auth/domain/authentication-failed.error";
import { WeakPasswordError } from "@/features/auth/domain/weak-password.error";
import { DomainError } from "@/shared/domain/domain-error.error";

describe("WeakPasswordError", () => {
  it("creates a typed authentication failure with a stable code", () => {
    const error = new WeakPasswordError();

    expect(error).toBeInstanceOf(Error);
    expect(error).toBeInstanceOf(DomainError);
    expect(error).toBeInstanceOf(AuthenticationFailedError);
    expect(error).toBeInstanceOf(WeakPasswordError);
    expect(error.name).toBe("WeakPasswordError");
    expect(error.code).toBe("WEAK_PASSWORD");
    expect(error.message).toBe("Password is too weak");
  });

  it("accepts a custom message", () => {
    const error = new WeakPasswordError("Password must be at least 8 characters");

    expect(error.message).toBe("Password must be at least 8 characters");
  });
});
