import type { LogoutOutput } from "../dtos/logout.dto";
import type { AuthGateway } from "../ports/auth-gateway.port";

export class LogoutCurrentSessionUseCase {
  constructor(private readonly authGateway: AuthGateway) {}

  async execute(): Promise<LogoutOutput> {
    return this.authGateway.signOutCurrentSession();
  }
}
