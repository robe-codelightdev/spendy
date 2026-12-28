import { DomainError } from "@/shared/domain/domain-error.error";

export class AuthenticationFailedError extends DomainError {
  readonly code = "AUTHENTICATION_FAILED";

  constructor(message = "Authentication failed") {
    super(message);
  }
}
