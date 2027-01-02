import { DomainError } from "@/shared/domain/domain-error.error";

export class InvalidProfileError extends DomainError {
  readonly code = "INVALID_PROFILE";

  constructor(message = "Invalid profile") {
    super(message);
  }
}
