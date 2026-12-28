import { DomainError } from "@/shared/domain/domain-error.error";

export class InvalidAuthUserError extends DomainError {
  readonly code = "INVALID_AUTH_USER";

  constructor(message = "Invalid authenticated user") {
    super(message);
  }
}
