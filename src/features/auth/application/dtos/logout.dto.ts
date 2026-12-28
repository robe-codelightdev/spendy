import type { Result } from "@/shared/domain/result";

import type { AuthGatewayError } from "../../domain/auth-gateway.error";

export type LogoutOutput = Result<void, AuthGatewayError>;
