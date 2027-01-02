import { describe, expect, it } from "vitest";

import { ProfileNotFoundError } from "@/features/profile/domain/profile-not-found.error";
import { DomainError } from "@/shared/domain/domain-error.error";

describe("ProfileNotFoundError", () => {
  it("creates a typed profile not-found failure with a stable code", () => {
    const error = new ProfileNotFoundError();

    expect(error).toBeInstanceOf(Error);
    expect(error).toBeInstanceOf(DomainError);
    expect(error).toBeInstanceOf(ProfileNotFoundError);
    expect(error.name).toBe("ProfileNotFoundError");
    expect(error.code).toBe("PROFILE_NOT_FOUND");
    expect(error.message).toBe("Profile not found");
  });

  it("accepts a custom message", () => {
    const error = new ProfileNotFoundError("Active profile is missing");

    expect(error.message).toBe("Active profile is missing");
  });
});
