import { describe, expect, it } from "vitest";

import { ImmutableProfileFieldError } from "@/features/profile/domain/immutable-profile-field.error";
import { DomainError } from "@/shared/domain/domain-error.error";

describe("ImmutableProfileFieldError", () => {
  it("creates a typed immutable profile field failure with a stable code", () => {
    const error = new ImmutableProfileFieldError();

    expect(error).toBeInstanceOf(Error);
    expect(error).toBeInstanceOf(DomainError);
    expect(error).toBeInstanceOf(ImmutableProfileFieldError);
    expect(error.name).toBe("ImmutableProfileFieldError");
    expect(error.code).toBe("IMMUTABLE_PROFILE_FIELD");
    expect(error.message).toBe("Profile field cannot be modified");
    expect(error.field).toBeUndefined();
  });

  it("records the attempted field name without a field value", () => {
    const error = new ImmutableProfileFieldError("baseCurrencyId");

    expect(error.field).toBe("baseCurrencyId");
    expect(error.message).toBe("Profile field cannot be modified");
  });

  it("accepts a custom message", () => {
    const error = new ImmutableProfileFieldError(
      "email",
      "Email cannot be changed",
    );

    expect(error.field).toBe("email");
    expect(error.message).toBe("Email cannot be changed");
  });
});
