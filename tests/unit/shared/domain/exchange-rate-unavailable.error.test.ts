import { describe, expect, it } from "vitest";
import { DomainError } from "@/shared/domain/domain-error.error";
import { ExchangeRateUnavailableError } from "@/shared/domain/exchange-rate-unavailable.error";

describe("ExchangeRateUnavailableError", () => {
  it("identifies unavailable exchange rate errors", () => {
    const error = new ExchangeRateUnavailableError(
      "Exchange rate is unavailable for USD:UYU",
    );

    expect(error).toBeInstanceOf(Error);
    expect(error).toBeInstanceOf(DomainError);
    expect(error.name).toBe("ExchangeRateUnavailableError");
    expect(error.code).toBe("EXCHANGE_RATE_UNAVAILABLE");
    expect(error.message).toBe("Exchange rate is unavailable for USD:UYU");
  });

  it("uses a default message", () => {
    const error = new ExchangeRateUnavailableError();

    expect(error.name).toBe("ExchangeRateUnavailableError");
    expect(error.code).toBe("EXCHANGE_RATE_UNAVAILABLE");
    expect(error.message).toBe("Exchange rate is unavailable");
  });
});
