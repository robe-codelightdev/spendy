import type { ExchangeRateUnavailableError } from "../../domain/exchange-rate-unavailable.error";
import type { Result } from "../../domain/result";

export interface ExchangeRateProvider {
  getRate(
    sourceCurrencyCode: string,
    targetCurrencyCode: string,
  ): Promise<Result<number, ExchangeRateUnavailableError>>;
}
