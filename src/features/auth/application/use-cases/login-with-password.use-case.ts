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
  ) {}

  async execute(input: LoginWithPasswordInput): Promise<LoginWithPasswordOutput> {
    const signInResult = await this.authGateway.signInWithPassword(input);
    if (isErr(signInResult)) {
      return err(signInResult.error);
    }

    const userResult = AuthUser.create(signInResult.value);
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
