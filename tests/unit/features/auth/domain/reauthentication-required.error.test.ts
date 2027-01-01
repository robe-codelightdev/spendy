import { describe, expect, it } from "vitest";

import { AuthenticationFailedError } from "@/features/auth/domain/authentication-failed.error";
import { ReauthenticationRequiredError } from "@/features/auth/domain/reauthentication-required.error";
import { DomainError } from "@/shared/domain/domain-error.error";

describe("ReauthenticationRequiredError", () => {
  it("creates a typed authentication failure with a stable code", () => {
    const error = new ReauthenticationRequiredError();

    expect(error).toBeInstanceOf(Error);
    expect(error).toBeInstanceOf(DomainError);
    expect(error).toBeInstanceOf(AuthenticationFailedError);
    expect(error).toBeInstanceOf(ReauthenticationRequiredError);
    expect(error.name).toBe("ReauthenticationRequiredError");
    expect(error.code).toBe("REAUTHENTICATION_REQUIRED");
    expect(error.message).toBe("Reauthentication required");
  });

  it("accepts a custom message", () => {
    const error = new ReauthenticationRequiredError(
      "Recent authentication is required",
    );

    expect(error.message).toBe("Recent authentication is required");
  });
});
