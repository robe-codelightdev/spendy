import { describe, expect, it } from "vitest";

import { InvalidProfileError } from "@/features/profile/domain/invalid-profile.error";
import { DomainError } from "@/shared/domain/domain-error.error";

describe("InvalidProfileError", () => {
  it("creates a typed profile validation failure with a stable code", () => {
    const error = new InvalidProfileError();

    expect(error).toBeInstanceOf(Error);
    expect(error).toBeInstanceOf(DomainError);
    expect(error).toBeInstanceOf(InvalidProfileError);
    expect(error.name).toBe("InvalidProfileError");
    expect(error.code).toBe("INVALID_PROFILE");
    expect(error.message).toBe("Invalid profile");
  });

  it("accepts a custom message", () => {
    const error = new InvalidProfileError("Full name is too long");

    expect(error.message).toBe("Full name is too long");
  });
});
