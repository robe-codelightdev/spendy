import { DomainError } from "./domain-error.error";

export class ExchangeRateUnavailableError extends DomainError {
  readonly code = "EXCHANGE_RATE_UNAVAILABLE";

  constructor(message = "Exchange rate is unavailable") {
    super(message);
  }
}
