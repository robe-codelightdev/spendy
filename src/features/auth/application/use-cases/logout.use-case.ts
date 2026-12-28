import type { LogoutOutput } from "../dtos/logout.dto";
import type { AuthGateway } from "../ports/auth-gateway.port";

export class LogoutUseCase {
  constructor(private readonly authGateway: AuthGateway) {}

  async execute(): Promise<LogoutOutput> {
    return this.authGateway.signOut();
  }
}
