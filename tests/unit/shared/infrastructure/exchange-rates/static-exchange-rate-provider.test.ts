import { describe, expect, it } from "vitest";
import { ExchangeRateUnavailableError } from "@/shared/domain/exchange-rate-unavailable.error";
import { isErr, isOk } from "@/shared/domain/result";
import { StaticExchangeRateProvider } from "@/shared/infrastructure/exchange-rates/static-exchange-rate-provider";

describe("StaticExchangeRateProvider", () => {
  it("resolves a configured pair asynchronously", async () => {
    const provider = new StaticExchangeRateProvider({ "USD:UYU": 40.5 });

    const pending = provider.getRate("USD", "UYU");
    expect(pending).toBeInstanceOf(Promise);

    const result = await pending;
    expect(isOk(result)).toBe(true);
    if (isOk(result)) {
      expect(result.value).toBe(40.5);
    }
  });

  it("returns rate 1 for identical currencies", async () => {
    const provider = new StaticExchangeRateProvider({ "USD:USD": 2 });

    const result = await provider.getRate("USD", "USD");

    expect(isOk(result)).toBe(true);
    if (isOk(result)) {
      expect(result.value).toBe(1);
    }
  });

  it("fails for unconfigured and inverse pairs", async () => {
    const provider = new StaticExchangeRateProvider({ "USD:UYU": 40.5 });

    const missing = await provider.getRate("EUR", "UYU");
    const inverse = await provider.getRate("UYU", "USD");

    expect(isErr(missing)).toBe(true);
    if (isErr(missing)) {
      expect(missing.error).toBeInstanceOf(ExchangeRateUnavailableError);
      expect(missing.error.code).toBe("EXCHANGE_RATE_UNAVAILABLE");
      expect(missing.error.message).toBe(
        "Exchange rate is unavailable for EUR:UYU",
      );
    }

    expect(isErr(inverse)).toBe(true);
    if (isErr(inverse)) {
      expect(inverse.error).toBeInstanceOf(ExchangeRateUnavailableError);
      expect(inverse.error.code).toBe("EXCHANGE_RATE_UNAVAILABLE");
    }
  });

  it("is isolated from later mutations of the input map", async () => {
    const rates: Record<string, number> = { "USD:UYU": 40.5 };
    const provider = new StaticExchangeRateProvider(rates);

    rates["USD:UYU"] = 99;
    rates["EUR:UYU"] = 45;

    const configured = await provider.getRate("USD", "UYU");
    const added = await provider.getRate("EUR", "UYU");

    expect(isOk(configured)).toBe(true);
    if (isOk(configured)) {
      expect(configured.value).toBe(40.5);
    }

    expect(isErr(added)).toBe(true);
  });
});
