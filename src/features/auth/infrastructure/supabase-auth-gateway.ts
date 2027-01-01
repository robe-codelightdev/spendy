import {
  isAuthPKCECodeVerifierMissingError,
  isAuthSessionMissingError,
  isAuthWeakPasswordError,
  type AuthError,
  type SupabaseClient,
  type User,
} from "@supabase/supabase-js";

import { err, ok, type Result } from "@/shared/domain/result";

import type { AuthenticatedUserRecord } from "../application/dtos/authenticated-user-record.dto";
import type {
  AuthGateway,
  ExchangeCodeForSessionGatewayInput,
  SendPasswordResetEmailGatewayInput,
  SignInWithPasswordGatewayInput,
  UpdatePasswordGatewayInput,
} from "../application/ports/auth-gateway.port";
import { AuthGatewayError } from "../domain/auth-gateway.error";
import { AuthenticationFailedError } from "../domain/authentication-failed.error";
import { ReauthenticationRequiredError } from "../domain/reauthentication-required.error";
import { SamePasswordError } from "../domain/same-password.error";
import { WeakPasswordError } from "../domain/weak-password.error";

const SIGN_IN_AUTH_FAILURE_CODES = new Set([
  "invalid_credentials",
  "email_not_confirmed",
  "user_banned",
]);
const CODE_EXCHANGE_REJECTION_CODES = new Set([
  "flow_state_not_found",
  "flow_state_expired",
  "bad_code_verifier",
  "pkce_code_verifier_not_found",
  "otp_expired",
  "invalid_grant",
]);
const SESSION_REFRESH_REJECTION_CODES = new Set([
  "refresh_token_not_found",
  "refresh_token_already_used",
]);
const PASSWORD_UPDATE_AUTH_FAILURE_CODES = new Set([
  "session_not_found",
  "session_expired",
]);
const REAUTHENTICATION_REQUIRED_CODES = new Set([
  "reauthentication_needed",
  "reauthentication_not_valid",
]);

function hasErrorCode(error: AuthError, codes: ReadonlySet<string>): boolean {
  return typeof error.code === "string" && codes.has(error.code);
}

function isSessionMissing(error: AuthError): boolean {
  return (
    isAuthSessionMissingError(error) ||
    error.code === "session_not_found" ||
    hasErrorCode(error, SESSION_REFRESH_REJECTION_CODES)
  );
}

function formatAuthError(error: AuthError): string {
  const code = typeof error.code === "string" ? error.code : "unknown_code";
  const status = typeof error.status === "number" ? String(error.status) : "no_status";
  return `name=${error.name}; code=${code}; status=${status}; message=${error.message}`;
}

function formatUnknownError(error: unknown): string {
  if (error instanceof Error) {
    return `name=${error.name}; message=${error.message}`;
  }

  return "unknown_error";
}

function toAuthenticatedUserRecord(user: User): AuthenticatedUserRecord {
  return {
    id: user.id,
    email: user.email ?? "",
  };
}

function mapSignInError(
  error: AuthError,
): AuthenticationFailedError | AuthGatewayError {
  if (
    hasErrorCode(error, SIGN_IN_AUTH_FAILURE_CODES) ||
    error.name === "AuthInvalidCredentialsError"
  ) {
    return new AuthenticationFailedError();
  }

  return new AuthGatewayError(`Supabase sign-in failed (${formatAuthError(error)})`);
}

function mapCodeExchangeError(
  error: AuthError,
): AuthenticationFailedError | AuthGatewayError {
  if (
    isAuthPKCECodeVerifierMissingError(error) ||
    error.name === "AuthPKCEGrantCodeExchangeError" ||
    hasErrorCode(error, CODE_EXCHANGE_REJECTION_CODES)
  ) {
    return new AuthenticationFailedError();
  }

  return new AuthGatewayError(
    `Supabase code exchange failed (${formatAuthError(error)})`,
  );
}

function mapUpdatePasswordError(
  error: AuthError,
): AuthenticationFailedError | AuthGatewayError {
  if (isAuthWeakPasswordError(error) || error.code === "weak_password") {
    return new WeakPasswordError();
  }

  if (error.code === "same_password") {
    return new SamePasswordError();
  }

  if (hasErrorCode(error, REAUTHENTICATION_REQUIRED_CODES)) {
    return new ReauthenticationRequiredError();
  }

  if (
    isSessionMissing(error) ||
    hasErrorCode(error, PASSWORD_UPDATE_AUTH_FAILURE_CODES)
  ) {
    return new AuthenticationFailedError();
  }

  return new AuthGatewayError(
    `Supabase password update failed (${formatAuthError(error)})`,
  );
}

export class SupabaseAuthGateway implements AuthGateway {
  constructor(private readonly client: SupabaseClient) {}

  async signInWithPassword(
    input: SignInWithPasswordGatewayInput,
  ): Promise<
    Result<
      AuthenticatedUserRecord,
      AuthenticationFailedError | AuthGatewayError
    >
  > {
    try {
      const result = await this.client.auth.signInWithPassword({
        email: input.email,
        password: input.password,
      });

      if (result.error) {
        return err(mapSignInError(result.error));
      }

      return ok(toAuthenticatedUserRecord(result.data.user));
    } catch (error) {
      return err(
        new AuthGatewayError(
          `Supabase sign-in failed (${formatUnknownError(error)})`,
        ),
      );
    }
  }

  async sendPasswordResetEmail(
    input: SendPasswordResetEmailGatewayInput,
  ): Promise<Result<void, AuthGatewayError>> {
    try {
      const result = await this.client.auth.resetPasswordForEmail(input.email, {
        redirectTo: input.redirectTo,
      });

      if (result.error) {
        return err(
          new AuthGatewayError(
            `Supabase password recovery request failed (${formatAuthError(result.error)})`,
          ),
        );
      }

      return ok(undefined);
    } catch (error) {
      return err(
        new AuthGatewayError(
          `Supabase password recovery request failed (${formatUnknownError(error)})`,
        ),
      );
    }
  }

  async updatePassword(
    input: UpdatePasswordGatewayInput,
  ): Promise<Result<void, AuthenticationFailedError | AuthGatewayError>> {
    try {
      const result = await this.client.auth.updateUser({
        password: input.password,
      });

      if (result.error) {
        return err(mapUpdatePasswordError(result.error));
      }

      return ok(undefined);
    } catch (error) {
      return err(
        new AuthGatewayError(
          `Supabase password update failed (${formatUnknownError(error)})`,
        ),
      );
    }
  }

  async signOut(): Promise<Result<void, AuthGatewayError>> {
    try {
      const result = await this.client.auth.signOut();

      if (result.error) {
        return err(
          new AuthGatewayError(
            `Supabase sign-out failed (${formatAuthError(result.error)})`,
          ),
        );
      }

      return ok(undefined);
    } catch (error) {
      return err(
        new AuthGatewayError(
          `Supabase sign-out failed (${formatUnknownError(error)})`,
        ),
      );
    }
  }

  async signOutCurrentSession(): Promise<Result<void, AuthGatewayError>> {
    try {
      const result = await this.client.auth.signOut({ scope: "local" });

      if (result.error) {
        return err(
          new AuthGatewayError(
            `Supabase current-session sign-out failed (${formatAuthError(result.error)})`,
          ),
        );
      }

      return ok(undefined);
    } catch (error) {
      return err(
        new AuthGatewayError(
          `Supabase current-session sign-out failed (${formatUnknownError(error)})`,
        ),
      );
    }
  }

  async signOutOtherSessions(): Promise<Result<void, AuthGatewayError>> {
    try {
      const result = await this.client.auth.signOut({ scope: "others" });

      if (result.error) {
        return err(
          new AuthGatewayError(
            `Supabase other-session sign-out failed (${formatAuthError(result.error)})`,
          ),
        );
      }

      return ok(undefined);
    } catch (error) {
      return err(
        new AuthGatewayError(
          `Supabase other-session sign-out failed (${formatUnknownError(error)})`,
        ),
      );
    }
  }

  async exchangeCodeForSession(
    input: ExchangeCodeForSessionGatewayInput,
  ): Promise<
    Result<
      AuthenticatedUserRecord,
      AuthenticationFailedError | AuthGatewayError
    >
  > {
    try {
      const result = await this.client.auth.exchangeCodeForSession(input.code);

      if (result.error) {
        return err(mapCodeExchangeError(result.error));
      }

      return ok(toAuthenticatedUserRecord(result.data.user));
    } catch (error) {
      return err(
        new AuthGatewayError(
          `Supabase code exchange failed (${formatUnknownError(error)})`,
        ),
      );
    }
  }

  async getUser(): Promise<
    Result<AuthenticatedUserRecord | null, AuthGatewayError>
  > {
    try {
      const result = await this.client.auth.getUser();

      if (result.error) {
        if (isSessionMissing(result.error)) {
          return ok(null);
        }

        return err(
          new AuthGatewayError(
            `Supabase user lookup failed (${formatAuthError(result.error)})`,
          ),
        );
      }

      if (!result.data.user) {
        return ok(null);
      }

      return ok(toAuthenticatedUserRecord(result.data.user));
    } catch (error) {
      return err(
        new AuthGatewayError(
          `Supabase user lookup failed (${formatUnknownError(error)})`,
        ),
      );
    }
  }
}
