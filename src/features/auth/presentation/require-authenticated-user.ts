import { io } from "next/cache";
import { redirect } from "next/navigation";
import { cache } from "react";

import { isErr } from "@/shared/domain/result";
import { routes } from "@/shared/presentation/routes";

import type { AuthUser } from "../domain/auth-user.entity";
import { createAuthContainer } from "../infrastructure/auth.container";
import { resolveSafeInternalPath } from "./safe-redirect-path";

export const getOptionalAuthenticatedUser = cache(
  async (): Promise<AuthUser | null> => {
    await io();
    try {
      const container = await createAuthContainer();
      const result = await container.getAuthenticatedUserUseCase.execute();

      if (isErr(result)) {
        return null;
      }

      return result.value;
    } catch {
      return null;
    }
  },
);

export async function requireAuthenticatedUser(
  nextPath?: string | null,
): Promise<AuthUser> {
  const user = await getOptionalAuthenticatedUser();
  if (user) {
    return user;
  }

  const safeNextPath = resolveSafeInternalPath(nextPath ?? null);
  redirect(routes.auth.login(safeNextPath ? { next: safeNextPath } : undefined));
}
