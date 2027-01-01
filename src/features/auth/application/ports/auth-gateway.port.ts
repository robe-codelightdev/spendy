import type { Result } from "@/shared/domain/result";

import type { AuthGatewayError } from "../../domain/auth-gateway.error";
import type { AuthenticationFailedError } from "../../domain/authentication-failed.error";
import type { AuthenticatedUserRecord } from "../dtos/authenticated-user-record.dto";

export type SignInWithPasswordGatewayInput = {
  email: string;
  password: string;
};

export type SendPasswordResetEmailGatewayInput = {
  email: string;
  redirectTo: string;
};

export type UpdatePasswordGatewayInput = {
  password: string;
};

export type ExchangeCodeForSessionGatewayInput = {
  code: string;
};

export interface AuthGateway {
  signInWithPassword(
    input: SignInWithPasswordGatewayInput,
  ): Promise<Result<AuthenticatedUserRecord, AuthenticationFailedError | AuthGatewayError>>;
  sendPasswordResetEmail(
    input: SendPasswordResetEmailGatewayInput,
  ): Promise<Result<void, AuthGatewayError>>;
  updatePassword(
    input: UpdatePasswordGatewayInput,
  ): Promise<Result<void, AuthenticationFailedError | AuthGatewayError>>;
  signOut(): Promise<Result<void, AuthGatewayError>>;
  signOutCurrentSession(): Promise<Result<void, AuthGatewayError>>;
  signOutOtherSessions(): Promise<Result<void, AuthGatewayError>>;
  exchangeCodeForSession(
    input: ExchangeCodeForSessionGatewayInput,
  ): Promise<Result<AuthenticatedUserRecord, AuthenticationFailedError | AuthGatewayError>>;
  getUser(): Promise<Result<AuthenticatedUserRecord | null, AuthGatewayError>>;
}
