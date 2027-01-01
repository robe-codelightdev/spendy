import { redirect } from "next/navigation";

import { routes } from "@/shared/presentation/routes";

import { getOptionalAuthenticatedUser } from "./require-authenticated-user";

export async function redirectAuthenticatedVisitor(): Promise<void> {
  const user = await getOptionalAuthenticatedUser();
  if (user) {
    redirect(routes.dashboard());
  }
}
