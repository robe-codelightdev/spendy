import type { Result } from "@/shared/domain/result";

import type { AuthGatewayError } from "../../domain/auth-gateway.error";
import type { AuthenticationFailedError } from "../../domain/authentication-failed.error";

export type UpdatePasswordInput = {
  password: string;
};

export type UpdatePasswordOutput = Result<void, AuthenticationFailedError | AuthGatewayError>;
