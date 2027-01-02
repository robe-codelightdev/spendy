import { describe, expect, it } from "vitest";

import { ProfilePersistenceError } from "@/features/profile/domain/profile-persistence.error";
import { DomainError } from "@/shared/domain/domain-error.error";

describe("ProfilePersistenceError", () => {
  it("creates a typed profile persistence failure with a stable code and generic message", () => {
    const error = new ProfilePersistenceError();

    expect(error).toBeInstanceOf(Error);
    expect(error).toBeInstanceOf(DomainError);
    expect(error).toBeInstanceOf(ProfilePersistenceError);
    expect(error.name).toBe("ProfilePersistenceError");
    expect(error.code).toBe("PROFILE_PERSISTENCE_FAILED");
    expect(error.message).toBe("Profile persistence failed");
  });

  it("accepts a custom message", () => {
    const error = new ProfilePersistenceError("Could not save profile");

    expect(error.message).toBe("Could not save profile");
  });
});
