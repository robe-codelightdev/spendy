import { DomainError } from "@/shared/domain/domain-error.error";

export class ProfileNotFoundError extends DomainError {
  readonly code = "PROFILE_NOT_FOUND";

  constructor(message = "Profile not found") {
    super(message);
  }
}
