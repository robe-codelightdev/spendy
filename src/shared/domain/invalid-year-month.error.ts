import { DomainError } from "./domain-error.error";

export class InvalidYearMonthError extends DomainError {
  readonly code = "INVALID_YEAR_MONTH";

  constructor(message = "Invalid year-month value") {
    super(message);
  }
}
