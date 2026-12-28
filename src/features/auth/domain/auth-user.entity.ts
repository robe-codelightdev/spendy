import { err, ok, type Result } from "@/shared/domain/result";

import { InvalidAuthUserError } from "./invalid-auth-user.error";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type AuthUserInput = {
  id: string;
  email: string;
};

export class AuthUser {
  private constructor(
    readonly id: string,
    readonly email: string,
  ) {}

  static create(input: AuthUserInput): Result<AuthUser, InvalidAuthUserError> {
    if (typeof input.id !== "string" || !UUID_PATTERN.test(input.id)) {
      return err(new InvalidAuthUserError("User id must be a valid UUID"));
    }

    if (typeof input.email !== "string") {
      return err(new InvalidAuthUserError("Email must be a valid email address"));
    }

    const email = input.email.trim();
    if (email.length === 0 || !EMAIL_PATTERN.test(email)) {
      return err(new InvalidAuthUserError("Email must be a valid email address"));
    }

    return ok(new AuthUser(input.id, email));
  }
}
