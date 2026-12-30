import { describe, expect, it } from "vitest";

import {
  AUTH_CALLBACK_ERROR_CODES,
  parseAuthCallbackErrorCode,
  resolveAuthCallbackErrorCode,
} from "@/features/auth/presentation/auth-callback-error-code";
import { AuthGatewayError } from "@/features/auth/domain/auth-gateway.error";
import { AuthenticationFailedError } from "@/features/auth/domain/authentication-failed.error";
import { BaseCurrencyUnavailableError } from "@/features/auth/domain/base-currency-unavailable.error";
import { InvalidAuthUserError } from "@/features/auth/domain/invalid-auth-user.error";
import { ProfileProvisioningError } from "@/features/auth/domain/profile-provisioning.error";

describe("parseAuthCallbackErrorCode", () => {
  it.each(AUTH_CALLBACK_ERROR_CODES)("recognizes known public code %s", (code) => {
    expect(parseAuthCallbackErrorCode(code)).toBe(code);
  });

  it.each([
    null,
    undefined,
    "",
    "unknown_error",
    "MISSING_CODE",
    "invalid_or_expired_link ",
    "<script>alert(1)</script>",
  ])("returns null for missing or manipulated value %j", (value) => {
    expect(parseAuthCallbackErrorCode(value)).toBeNull();
  });
});

describe("resolveAuthCallbackErrorCode", () => {
  it("maps authentication rejection to invalid_or_expired_link", () => {
    expect(resolveAuthCallbackErrorCode(new AuthenticationFailedError())).toBe(
      "invalid_or_expired_link",
    );
  });

  it("maps gateway failure to auth_unavailable", () => {
    expect(resolveAuthCallbackErrorCode(new AuthGatewayError())).toBe(
      "auth_unavailable",
    );
  });

  it("maps invalid user identity to invalid_account", () => {
    expect(resolveAuthCallbackErrorCode(new InvalidAuthUserError())).toBe(
      "invalid_account",
    );
  });

  it("maps profile provisioning failure to profile_setup_failed", () => {
    expect(resolveAuthCallbackErrorCode(new ProfileProvisioningError())).toBe(
      "profile_setup_failed",
    );
  });

  it("maps unavailable base currency to profile_setup_failed", () => {
    expect(resolveAuthCallbackErrorCode(new BaseCurrencyUnavailableError())).toBe(
      "profile_setup_failed",
    );
  });

  it.each([new Error("Unexpected"), "unexpected", null])(
    "maps unexpected error %j to unexpected_error",
    (error) => {
      expect(resolveAuthCallbackErrorCode(error)).toBe("unexpected_error");
    },
  );
});
