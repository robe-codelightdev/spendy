import { AuthGatewayError } from "../domain/auth-gateway.error";
import { AuthenticationFailedError } from "../domain/authentication-failed.error";
import { InvalidAuthUserError } from "../domain/invalid-auth-user.error";
import { ProfileProvisioningError } from "../domain/profile-provisioning.error";

export const AUTH_CALLBACK_ERROR_CODES = [
  "missing_code",
  "invalid_or_expired_link",
  "auth_unavailable",
  "invalid_account",
  "profile_setup_failed",
  "unexpected_error",
] as const;

export type AuthCallbackErrorCode = (typeof AUTH_CALLBACK_ERROR_CODES)[number];

const AUTH_CALLBACK_ERROR_CODE_SET: ReadonlySet<string> = new Set(
  AUTH_CALLBACK_ERROR_CODES,
);

export function parseAuthCallbackErrorCode(
  value: string | null | undefined,
): AuthCallbackErrorCode | null {
  if (!value || !AUTH_CALLBACK_ERROR_CODE_SET.has(value)) {
    return null;
  }

  return value as AuthCallbackErrorCode;
}

export function resolveAuthCallbackErrorCode(
  error: unknown,
): AuthCallbackErrorCode {
  if (error instanceof AuthenticationFailedError) {
    return "invalid_or_expired_link";
  }

  if (error instanceof AuthGatewayError) {
    return "auth_unavailable";
  }

  if (error instanceof InvalidAuthUserError) {
    return "invalid_account";
  }

  if (error instanceof ProfileProvisioningError) {
    return "profile_setup_failed";
  }

  return "unexpected_error";
}
