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
  ) {}

  async execute(input: CompleteAuthCallbackInput): Promise<CompleteAuthCallbackOutput> {
    const exchangeResult = await this.authGateway.exchangeCodeForSession(input);
    if (isErr(exchangeResult)) {
      return err(exchangeResult.error);
    }

    const userResult = AuthUser.create(exchangeResult.value);
    if (isErr(userResult)) {
      return err(userResult.error);
    }

    const provisionResult = await this.profileProvisioner.ensureInitialProfile({
      userId: userResult.value.id,
      email: userResult.value.email,
    });
    if (isErr(provisionResult)) {
      return err(provisionResult.error);
    }

    return ok(userResult.value);
  }
}
