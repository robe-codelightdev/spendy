import type { Observability } from "@/shared/application/ports/observability.port";
import type { DomainError } from "@/shared/domain/domain-error.error";
import { err, isErr, ok } from "@/shared/domain/result";

import { AuthUser } from "../../domain/auth-user.entity";
import type {
  CompleteAuthCallbackInput,
  CompleteAuthCallbackOutput,
} from "../dtos/complete-auth-callback.dto";
import type { AuthGateway } from "../ports/auth-gateway.port";
import type { ProfileProvisioner } from "../ports/profile-provisioner.port";

export class CompleteAuthCallbackUseCase {
  constructor(
    private readonly authGateway: AuthGateway,
    private readonly profileProvisioner: ProfileProvisioner,
    private readonly observability: Observability,
  ) {}

  async execute(input: CompleteAuthCallbackInput): Promise<CompleteAuthCallbackOutput> {
    const exchangeResult = await this.authGateway.exchangeCodeForSession(input);
    if (isErr(exchangeResult)) {
      this.logFailure("Auth callback failed", exchangeResult.error);
      return err(exchangeResult.error);
    }

    const userResult = AuthUser.create(exchangeResult.value);
    if (isErr(userResult)) {
      this.logFailure("Auth callback failed", userResult.error);
      await this.cleanupSession(userResult.error);
      return err(userResult.error);
    }

    const provisionResult = await this.profileProvisioner.ensureInitialProfile({
      userId: userResult.value.id,
      email: userResult.value.email,
    });
    if (isErr(provisionResult)) {
      this.logFailure("Auth callback failed", provisionResult.error);
      await this.cleanupSession(provisionResult.error);
      return err(provisionResult.error);
    }

    return ok(userResult.value);
  }

  private logFailure(message: string, error: DomainError): void {
    this.observability.error(message, {
      feature: "auth",
      operation: "complete_auth_callback",
      errorCode: error.code,
      errorName: error.name,
      errorMessage: error.message,
    });
  }

  private async cleanupSession(originalError: DomainError): Promise<void> {
    try {
      const signOutResult = await this.authGateway.signOutCurrentSession();
      if (isErr(signOutResult)) {
        this.observability.error("Auth callback session cleanup failed", {
          feature: "auth",
          operation: "complete_auth_callback",
          originalErrorCode: originalError.code,
          errorCode: signOutResult.error.code,
          errorName: signOutResult.error.name,
          errorMessage: signOutResult.error.message,
        });
      }
    } catch (error) {
      this.observability.error("Auth callback session cleanup failed", {
        feature: "auth",
        operation: "complete_auth_callback",
        originalErrorCode: originalError.code,
        errorName: error instanceof Error ? error.name : "UnknownError",
        errorMessage:
          error instanceof Error ? error.message : "Unknown session cleanup failure",
      });
    }
  }
}
