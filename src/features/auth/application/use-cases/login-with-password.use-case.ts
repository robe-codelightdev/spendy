import type { Observability } from "@/shared/application/ports/observability.port";
import type { DomainError } from "@/shared/domain/domain-error.error";
import { err, isErr, ok } from "@/shared/domain/result";

import { AuthUser } from "../../domain/auth-user.entity";
import type {
  LoginWithPasswordInput,
  LoginWithPasswordOutput,
} from "../dtos/login-with-password.dto";
import type { AuthGateway } from "../ports/auth-gateway.port";
import type { ProfileProvisioner } from "../ports/profile-provisioner.port";

export class LoginWithPasswordUseCase {
  constructor(
    private readonly authGateway: AuthGateway,
    private readonly profileProvisioner: ProfileProvisioner,
    private readonly observability: Observability,
  ) {}

  async execute(input: LoginWithPasswordInput): Promise<LoginWithPasswordOutput> {
    const signInResult = await this.authGateway.signInWithPassword(input);
    if (isErr(signInResult)) {
      this.logFailure("Password login failed", signInResult.error);
      return err(signInResult.error);
    }

    const userResult = AuthUser.create(signInResult.value);
    if (isErr(userResult)) {
      this.logFailure("Password login failed", userResult.error);
      await this.cleanupSession(userResult.error);
      return err(userResult.error);
    }

    const provisionResult = await this.profileProvisioner.ensureInitialProfile({
      userId: userResult.value.id,
      email: userResult.value.email,
    });
    if (isErr(provisionResult)) {
      this.logFailure("Password login failed", provisionResult.error);
      await this.cleanupSession(provisionResult.error);
      return err(provisionResult.error);
    }

    return ok(userResult.value);
  }

  private logFailure(message: string, error: DomainError): void {
    this.observability.error(message, {
      feature: "auth",
      operation: "login_with_password",
      errorCode: error.code,
      errorName: error.name,
      errorMessage: error.message,
    });
  }

  private async cleanupSession(originalError: DomainError): Promise<void> {
    try {
      const signOutResult = await this.authGateway.signOutCurrentSession();
      if (isErr(signOutResult)) {
        this.observability.error("Password login session cleanup failed", {
          feature: "auth",
          operation: "login_with_password",
          originalErrorCode: originalError.code,
          errorCode: signOutResult.error.code,
          errorName: signOutResult.error.name,
          errorMessage: signOutResult.error.message,
        });
      }
    } catch (error) {
      this.observability.error("Password login session cleanup failed", {
        feature: "auth",
        operation: "login_with_password",
        originalErrorCode: originalError.code,
        errorName: error instanceof Error ? error.name : "UnknownError",
        errorMessage:
          error instanceof Error ? error.message : "Unknown session cleanup failure",
      });
    }
  }
}
