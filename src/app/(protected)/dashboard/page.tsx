import { getTranslations } from "next-intl/server";

import { LogoutForm } from "@/features/auth/presentation/logout-form";
import { requireAuthenticatedUser } from "@/features/auth/presentation/require-authenticated-user";
import { routes } from "@/shared/presentation/routes";

export const instant = false;

export default async function DashboardPage() {
  await requireAuthenticatedUser(routes.dashboard());
  const t = await getTranslations("auth");

  return (
    <section className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-bold tracking-tight text-on-surface">
          {t("dashboard.title")}
        </h1>
        <p className="text-sm text-on-surface-variant">
          {t("dashboard.placeholder")}
        </p>
      </div>
      <LogoutForm />
    </section>
  );
}
