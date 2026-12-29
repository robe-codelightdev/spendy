import { createSupabaseServerClient } from "@/shared/infrastructure/supabase/server-client";

import { GetAuthenticatedUserUseCase } from "../application/use-cases/get-authenticated-user.use-case";
import { LogoutUseCase } from "../application/use-cases/logout.use-case";
import { RequestPasswordResetUseCase } from "../application/use-cases/request-password-reset.use-case";
import { UpdatePasswordUseCase } from "../application/use-cases/update-password.use-case";
import { SupabaseAuthGateway } from "./supabase-auth-gateway";

export async function createAuthContainer() {
  const client = await createSupabaseServerClient();
  const authGateway = new SupabaseAuthGateway(client);

  return {
    getAuthenticatedUserUseCase: new GetAuthenticatedUserUseCase(authGateway),
    logoutUseCase: new LogoutUseCase(authGateway),
    requestPasswordResetUseCase: new RequestPasswordResetUseCase(authGateway),
    updatePasswordUseCase: new UpdatePasswordUseCase(authGateway),
  };
}
