import { db } from "@/shared/infrastructure/db/client";
import { observability } from "@/shared/infrastructure/observability/default-observability";
import { createSupabaseServerClient } from "@/shared/infrastructure/supabase/server-client";

import { CompleteAuthCallbackUseCase } from "../application/use-cases/complete-auth-callback.use-case";
import { GetAuthenticatedUserUseCase } from "../application/use-cases/get-authenticated-user.use-case";
import { LoginWithPasswordUseCase } from "../application/use-cases/login-with-password.use-case";
import { LogoutCurrentSessionUseCase } from "../application/use-cases/logout-current-session.use-case";
import { LogoutUseCase } from "../application/use-cases/logout.use-case";
import { RequestPasswordResetUseCase } from "../application/use-cases/request-password-reset.use-case";
import { UpdatePasswordUseCase } from "../application/use-cases/update-password.use-case";
import { DrizzleProfileProvisioner } from "./drizzle-profile-provisioner";
import { SupabaseAuthGateway } from "./supabase-auth-gateway";

export async function createAuthContainer() {
  const client = await createSupabaseServerClient();
  const authGateway = new SupabaseAuthGateway(client);
  const profileProvisioner = new DrizzleProfileProvisioner(db);

  return {
    completeAuthCallbackUseCase: new CompleteAuthCallbackUseCase(
      authGateway,
      profileProvisioner,
      observability,
    ),
    getAuthenticatedUserUseCase: new GetAuthenticatedUserUseCase(authGateway),
    loginWithPasswordUseCase: new LoginWithPasswordUseCase(
      authGateway,
      profileProvisioner,
      observability,
    ),
    logoutUseCase: new LogoutUseCase(authGateway),
    logoutCurrentSessionUseCase: new LogoutCurrentSessionUseCase(
      authGateway,
    ),
    requestPasswordResetUseCase: new RequestPasswordResetUseCase(authGateway),
    updatePasswordUseCase: new UpdatePasswordUseCase(
      authGateway,
      observability,
    ),
  };
}
