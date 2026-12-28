import type {
  UpdatePasswordInput,
  UpdatePasswordOutput,
} from "../dtos/update-password.dto";
import type { AuthGateway } from "../ports/auth-gateway.port";

export class UpdatePasswordUseCase {
  constructor(private readonly authGateway: AuthGateway) {}

  async execute(input: UpdatePasswordInput): Promise<UpdatePasswordOutput> {
    return this.authGateway.updatePassword(input);
  }
}
