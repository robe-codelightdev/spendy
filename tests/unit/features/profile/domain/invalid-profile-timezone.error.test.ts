import { describe, expect, it } from "vitest";

import { InvalidProfileTimezoneError } from "@/features/profile/domain/invalid-profile-timezone.error";
import { DomainError } from "@/shared/domain/domain-error.error";

describe("InvalidProfileTimezoneError", () => {
  it("creates a typed profile timezone failure with a stable code", () => {
    const error = new InvalidProfileTimezoneError();

    expect(error).toBeInstanceOf(Error);
    expect(error).toBeInstanceOf(DomainError);
    expect(error).toBeInstanceOf(InvalidProfileTimezoneError);
    expect(error.name).toBe("InvalidProfileTimezoneError");
    expect(error.code).toBe("INVALID_PROFILE_TIMEZONE");
    expect(error.message).toBe("Invalid profile timezone");
  });

  it("accepts a custom message", () => {
    const error = new InvalidProfileTimezoneError("Timezone is not supported");

    expect(error.message).toBe("Timezone is not supported");
  });
});
