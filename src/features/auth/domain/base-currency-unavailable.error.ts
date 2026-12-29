import { ProfileProvisioningError } from "./profile-provisioning.error";

export class BaseCurrencyUnavailableError extends ProfileProvisioningError {
  override readonly code = "BASE_CURRENCY_UNAVAILABLE";

  constructor(message = "Base currency is unavailable") {
    super(message);
  }
}
