import { describe, expect, it } from "vitest";

import { AuthenticationFailedError } from "@/features/auth/domain/authentication-failed.error";
import { SamePasswordError } from "@/features/auth/domain/same-password.error";
import { DomainError } from "@/shared/domain/domain-error.error";

describe("SamePasswordError", () => {
  it("creates a typed authentication failure with a stable code", () => {
    const error = new SamePasswordError();

    expect(error).toBeInstanceOf(Error);
    expect(error).toBeInstanceOf(DomainError);
    expect(error).toBeInstanceOf(AuthenticationFailedError);
    expect(error).toBeInstanceOf(SamePasswordError);
    expect(error.name).toBe("SamePasswordError");
    expect(error.code).toBe("SAME_PASSWORD");
    expect(error.message).toBe(
      "New password must differ from the current password",
    );
  });

  it("accepts a custom message", () => {
    const error = new SamePasswordError("Password was already used");

    expect(error.message).toBe("Password was already used");
  });
});
