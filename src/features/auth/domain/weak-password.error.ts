import { AuthenticationFailedError } from "./authentication-failed.error";

export class WeakPasswordError extends AuthenticationFailedError {
  override readonly code = "WEAK_PASSWORD";

  constructor(message = "Password is too weak") {
    super(message);
  }
}
