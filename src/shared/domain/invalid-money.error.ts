import { DomainError } from "./domain-error.error";

export class InvalidMoneyError extends DomainError {
  readonly code = "INVALID_MONEY";

  constructor(message = "Invalid monetary amount") {
    super(message);
  }
}
