import { describe, expect, it } from "vitest";

import { InvalidProfileLocaleError } from "@/features/profile/domain/invalid-profile-locale.error";
import { DomainError } from "@/shared/domain/domain-error.error";

describe("InvalidProfileLocaleError", () => {
  it("creates a typed profile locale failure with a stable code", () => {
    const error = new InvalidProfileLocaleError();

    expect(error).toBeInstanceOf(Error);
    expect(error).toBeInstanceOf(DomainError);
    expect(error).toBeInstanceOf(InvalidProfileLocaleError);
    expect(error.name).toBe("InvalidProfileLocaleError");
    expect(error.code).toBe("INVALID_PROFILE_LOCALE");
    expect(error.message).toBe("Invalid profile locale");
  });

  it("accepts a custom message", () => {
    const error = new InvalidProfileLocaleError("Locale is not supported");

    expect(error.message).toBe("Locale is not supported");
  });
});
