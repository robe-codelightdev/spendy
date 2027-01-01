import type { Observability } from "@/shared/application/ports/observability.port";
import { isErr, ok } from "@/shared/domain/result";

import type {
  UpdatePasswordInput,
  UpdatePasswordOutput,
} from "../dtos/update-password.dto";
import type { AuthGateway } from "../ports/auth-gateway.port";

export class UpdatePasswordUseCase {
  constructor(
    private readonly authGateway: AuthGateway,
    private readonly observability: Observability,
  ) {}

  async execute(input: UpdatePasswordInput): Promise<UpdatePasswordOutput> {
    const updateResult = await this.authGateway.updatePassword(input);
    if (isErr(updateResult)) {
      return updateResult;
    }

    await this.revokeOtherSessions();
    return ok(undefined);
  }

  private async revokeOtherSessions(): Promise<void> {
    try {
      const signOutResult = await this.authGateway.signOutOtherSessions();
      if (isErr(signOutResult)) {
        this.observability.error("Password update session revocation failed", {
          feature: "auth",
          operation: "update_password",
          errorCode: signOutResult.error.code,
          errorName: signOutResult.error.name,
          errorMessage: signOutResult.error.message,
        });
      }
    } catch (error) {
      this.observability.error("Password update session revocation failed", {
        feature: "auth",
        operation: "update_password",
        errorName: error instanceof Error ? error.name : "UnknownError",
        errorMessage:
          error instanceof Error
            ? error.message
            : "Unknown session revocation failure",
      });
    }
  }
}
