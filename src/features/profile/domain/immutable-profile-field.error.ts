import { DomainError } from "@/shared/domain/domain-error.error";

const DEFAULT_MESSAGE = "Profile field cannot be modified";

export class ImmutableProfileFieldError extends DomainError {
  readonly code = "IMMUTABLE_PROFILE_FIELD";
  readonly field: string | undefined;

  constructor(field?: string, message = DEFAULT_MESSAGE) {
    super(message);
    this.field = field;
  }
}
