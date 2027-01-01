import type {
  AuthGateway,
  ExchangeCodeForSessionGatewayInput,
  SendPasswordResetEmailGatewayInput,
  SignInWithPasswordGatewayInput,
  UpdatePasswordGatewayInput,
} from "@/features/auth/application/ports/auth-gateway.port";
import type { AuthenticatedUserRecord } from "@/features/auth/application/dtos/authenticated-user-record.dto";
import type { AuthGatewayError } from "@/features/auth/domain/auth-gateway.error";
import type { AuthenticationFailedError } from "@/features/auth/domain/authentication-failed.error";
import { ok, type Result } from "@/shared/domain/result";

export class FakeAuthGateway implements AuthGateway {
  signInWithPasswordCalls: SignInWithPasswordGatewayInput[] = [];
  sendPasswordResetEmailCalls: SendPasswordResetEmailGatewayInput[] = [];
  updatePasswordCalls: UpdatePasswordGatewayInput[] = [];
  signOutCalls = 0;
  signOutCurrentSessionCalls = 0;
  signOutOtherSessionsCalls = 0;
  exchangeCodeForSessionCalls: ExchangeCodeForSessionGatewayInput[] = [];
  getUserCalls = 0;

  signInWithPasswordResult: Result<
    AuthenticatedUserRecord,
    AuthenticationFailedError | AuthGatewayError
  > = ok({ id: "550e8400-e29b-41d4-a716-446655440000", email: "person@example.com" });

  sendPasswordResetEmailResult: Result<void, AuthGatewayError> = ok(undefined);
  updatePasswordResult: Result<void, AuthenticationFailedError | AuthGatewayError> = ok(undefined);
  signOutResult: Result<void, AuthGatewayError> = ok(undefined);
  signOutCurrentSessionResult: Result<void, AuthGatewayError> = ok(undefined);
  signOutOtherSessionsResult: Result<void, AuthGatewayError> = ok(undefined);
  exchangeCodeForSessionResult: Result<
    AuthenticatedUserRecord,
    AuthenticationFailedError | AuthGatewayError
  > = ok({ id: "550e8400-e29b-41d4-a716-446655440000", email: "person@example.com" });
  getUserResult: Result<AuthenticatedUserRecord | null, AuthGatewayError> = ok(null);

  async signInWithPassword(
    input: SignInWithPasswordGatewayInput,
  ): Promise<Result<AuthenticatedUserRecord, AuthenticationFailedError | AuthGatewayError>> {
    this.signInWithPasswordCalls.push(input);
    return this.signInWithPasswordResult;
  }

  async sendPasswordResetEmail(
    input: SendPasswordResetEmailGatewayInput,
  ): Promise<Result<void, AuthGatewayError>> {
    this.sendPasswordResetEmailCalls.push(input);
    return this.sendPasswordResetEmailResult;
  }

  async updatePassword(
    input: UpdatePasswordGatewayInput,
  ): Promise<Result<void, AuthenticationFailedError | AuthGatewayError>> {
    this.updatePasswordCalls.push(input);
    return this.updatePasswordResult;
  }

  async signOut(): Promise<Result<void, AuthGatewayError>> {
    this.signOutCalls += 1;
    return this.signOutResult;
  }

  async signOutCurrentSession(): Promise<Result<void, AuthGatewayError>> {
    this.signOutCurrentSessionCalls += 1;
    return this.signOutCurrentSessionResult;
  }

  async signOutOtherSessions(): Promise<Result<void, AuthGatewayError>> {
    this.signOutOtherSessionsCalls += 1;
    return this.signOutOtherSessionsResult;
  }

  async exchangeCodeForSession(
    input: ExchangeCodeForSessionGatewayInput,
  ): Promise<Result<AuthenticatedUserRecord, AuthenticationFailedError | AuthGatewayError>> {
    this.exchangeCodeForSessionCalls.push(input);
    return this.exchangeCodeForSessionResult;
  }

  async getUser(): Promise<Result<AuthenticatedUserRecord | null, AuthGatewayError>> {
    this.getUserCalls += 1;
    return this.getUserResult;
  }
}
