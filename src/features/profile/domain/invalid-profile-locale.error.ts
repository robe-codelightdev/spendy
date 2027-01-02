import { DomainError } from "@/shared/domain/domain-error.error";

export class InvalidProfileLocaleError extends DomainError {
  readonly code = "INVALID_PROFILE_LOCALE";

  constructor(message = "Invalid profile locale") {
    super(message);
  }
}
