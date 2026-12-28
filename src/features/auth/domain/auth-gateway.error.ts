import { DomainError } from "@/shared/domain/domain-error.error";

export class AuthGatewayError extends DomainError {
  readonly code = "AUTH_GATEWAY_ERROR";

  constructor(message = "Authentication gateway error") {
    super(message);
  }
}
