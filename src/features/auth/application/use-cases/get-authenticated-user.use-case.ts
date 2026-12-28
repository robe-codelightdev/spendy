import { err, isErr, ok } from "@/shared/domain/result";

import { AuthUser } from "../../domain/auth-user.entity";
import type { GetAuthenticatedUserOutput } from "../dtos/get-authenticated-user.dto";
import type { AuthGateway } from "../ports/auth-gateway.port";

export class GetAuthenticatedUserUseCase {
  constructor(private readonly authGateway: AuthGateway) {}

  async execute(): Promise<GetAuthenticatedUserOutput> {
    const result = await this.authGateway.getUser();
    if (isErr(result)) {
      return err(result.error);
    }

    if (result.value === null) {
      return ok(null);
    }

    const userResult = AuthUser.create(result.value);
    if (isErr(userResult)) {
      return err(userResult.error);
    }

    return ok(userResult.value);
  }
}
