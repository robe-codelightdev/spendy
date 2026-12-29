import { describe, expect, it } from "vitest";

import { BaseCurrencyUnavailableError } from "@/features/auth/domain/base-currency-unavailable.error";
import { ProfileProvisioningError } from "@/features/auth/domain/profile-provisioning.error";
import { DomainError } from "@/shared/domain/domain-error.error";

describe("BaseCurrencyUnavailableError", () => {
  it("creates a typed profile provisioning failure with a stable code", () => {
    const error = new BaseCurrencyUnavailableError();

    expect(error).toBeInstanceOf(Error);
    expect(error).toBeInstanceOf(DomainError);
    expect(error).toBeInstanceOf(ProfileProvisioningError);
    expect(error).toBeInstanceOf(BaseCurrencyUnavailableError);
    expect(error.name).toBe("BaseCurrencyUnavailableError");
    expect(error.code).toBe("BASE_CURRENCY_UNAVAILABLE");
    expect(error.message).toBe("Base currency is unavailable");
  });

  it("accepts a custom message", () => {
    const error = new BaseCurrencyUnavailableError(
      "UYU currency is unavailable",
    );

    expect(error.message).toBe("UYU currency is unavailable");
  });
});
