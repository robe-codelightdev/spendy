import { DomainError } from "@/shared/domain/domain-error.error";

export class ProfilePersistenceError extends DomainError {
  readonly code = "PROFILE_PERSISTENCE_FAILED";

  constructor(message = "Profile persistence failed") {
    super(message);
  }
}
