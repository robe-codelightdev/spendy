import type { Result } from "@/shared/domain/result";

import type { AuthUser } from "../../domain/auth-user.entity";
import type { AuthGatewayError } from "../../domain/auth-gateway.error";
import type { InvalidAuthUserError } from "../../domain/invalid-auth-user.error";

export type GetAuthenticatedUserOutput = Result<
  AuthUser | null,
  AuthGatewayError | InvalidAuthUserError
>;
