import type {
  RequestPasswordResetInput,
  RequestPasswordResetOutput,
} from "../dtos/request-password-reset.dto";
import type { AuthGateway } from "../ports/auth-gateway.port";

export class RequestPasswordResetUseCase {
  constructor(private readonly authGateway: AuthGateway) {}

  async execute(input: RequestPasswordResetInput): Promise<RequestPasswordResetOutput> {
    return this.authGateway.sendPasswordResetEmail(input);
  }
}
