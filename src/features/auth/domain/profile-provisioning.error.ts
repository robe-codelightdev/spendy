import { DomainError } from "@/shared/domain/domain-error.error";

export class ProfileProvisioningError extends DomainError {
  readonly code = "PROFILE_PROVISIONING_FAILED";

  constructor(message = "Profile provisioning failed") {
    super(message);
  }
}
