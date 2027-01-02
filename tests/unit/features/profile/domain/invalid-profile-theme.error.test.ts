import { describe, expect, it } from "vitest";

import { InvalidProfileThemeError } from "@/features/profile/domain/invalid-profile-theme.error";
import { DomainError } from "@/shared/domain/domain-error.error";

describe("InvalidProfileThemeError", () => {
  it("creates a typed profile theme failure with a stable code", () => {
    const error = new InvalidProfileThemeError();

    expect(error).toBeInstanceOf(Error);
    expect(error).toBeInstanceOf(DomainError);
    expect(error).toBeInstanceOf(InvalidProfileThemeError);
    expect(error.name).toBe("InvalidProfileThemeError");
    expect(error.code).toBe("INVALID_PROFILE_THEME");
    expect(error.message).toBe("Invalid profile theme");
  });

  it("accepts a custom message", () => {
    const error = new InvalidProfileThemeError("Theme is not supported");

    expect(error.message).toBe("Theme is not supported");
  });
});
