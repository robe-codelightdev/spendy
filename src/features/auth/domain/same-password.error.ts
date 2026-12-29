import { AuthenticationFailedError } from "./authentication-failed.error";

export class SamePasswordError extends AuthenticationFailedError {
  override readonly code = "SAME_PASSWORD";

  constructor(message = "New password must differ from the current password") {
    super(message);
  }
}
