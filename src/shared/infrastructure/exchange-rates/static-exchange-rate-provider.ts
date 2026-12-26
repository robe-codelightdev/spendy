import type { ExchangeRateProvider } from "../../application/ports/exchange-rate-provider.port";
import { ExchangeRateUnavailableError } from "../../domain/exchange-rate-unavailable.error";
import { err, ok, type Result } from "../../domain/result";

export class StaticExchangeRateProvider implements ExchangeRateProvider {
  private readonly rates: ReadonlyMap<string, number>;

  constructor(rates: Readonly<Record<string, number>> = {}) {
    this.rates = new Map(Object.entries(rates));
  }

  async getRate(
    sourceCurrencyCode: string,
    targetCurrencyCode: string,
  ): Promise<Result<number, ExchangeRateUnavailableError>> {
    if (sourceCurrencyCode === targetCurrencyCode) {
      return ok(1);
    }

    const rate = this.rates.get(
      `${sourceCurrencyCode}:${targetCurrencyCode}`,
    );

    if (rate === undefined) {
      return err(
        new ExchangeRateUnavailableError(
          `Exchange rate is unavailable for ${sourceCurrencyCode}:${targetCurrencyCode}`,
        ),
      );
    }

    return ok(rate);
  }
}
