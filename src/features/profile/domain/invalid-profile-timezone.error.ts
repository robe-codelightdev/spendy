import { DomainError } from "@/shared/domain/domain-error.error";

export class InvalidProfileTimezoneError extends DomainError {
  readonly code = "INVALID_PROFILE_TIMEZONE";

  constructor(message = "Invalid profile timezone") {
    super(message);
  }
}
