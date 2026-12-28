import type { Result } from "@/shared/domain/result";

import type { AuthGatewayError } from "../../domain/auth-gateway.error";

export type RequestPasswordResetInput = {
  email: string;
  redirectTo: string;
};

export type RequestPasswordResetOutput = Result<void, AuthGatewayError>;
