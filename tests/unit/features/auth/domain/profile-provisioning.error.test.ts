import { describe, expect, it } from "vitest";

import { ProfileProvisioningError } from "@/features/auth/domain/profile-provisioning.error";
import { DomainError } from "@/shared/domain/domain-error.error";

describe("ProfileProvisioningError", () => {
  it("creates a typed domain error with stable identity", () => {
    const error = new ProfileProvisioningError();

    expect(error).toBeInstanceOf(Error);
    expect(error).toBeInstanceOf(DomainError);
    expect(error).toBeInstanceOf(ProfileProvisioningError);
    expect(error.name).toBe("ProfileProvisioningError");
    expect(error.code).toBe("PROFILE_PROVISIONING_FAILED");
    expect(error.message).toBe("Profile provisioning failed");
  });

  it("accepts a custom message", () => {
    const error = new ProfileProvisioningError("Could not create profile");

    expect(error.message).toBe("Could not create profile");
  });
});
