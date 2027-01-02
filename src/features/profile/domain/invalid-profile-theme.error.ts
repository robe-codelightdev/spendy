import { DomainError } from "@/shared/domain/domain-error.error";

export class InvalidProfileThemeError extends DomainError {
  readonly code = "INVALID_PROFILE_THEME";

  constructor(message = "Invalid profile theme") {
    super(message);
  }
}
