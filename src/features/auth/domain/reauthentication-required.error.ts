import { AuthenticationFailedError } from "./authentication-failed.error";

export class ReauthenticationRequiredError extends AuthenticationFailedError {
  override readonly code = "REAUTHENTICATION_REQUIRED";

  constructor(message = "Reauthentication required") {
    super(message);
  }
}
