import { getTranslations } from "next-intl/server";

import { redirectAuthenticatedVisitor } from "@/features/auth/presentation/redirect-authenticated-visitor";
import { Button } from "@/shared/presentation/components/button";
import { routes } from "@/shared/presentation/routes";

export const instant = false;

export default async function Home() {
  await redirectAuthenticatedVisitor();

  const t = await getTranslations("common");

  return (
    <main className="flex min-h-screen flex-1 flex-col items-center justify-center gap-6 bg-surface px-6 py-12 text-center">
      <div className="flex max-w-md flex-col items-center gap-3">
        <span className="text-sm font-semibold uppercase tracking-wide text-primary">
          {t("brandName")}
        </span>
        <h1 className="text-3xl font-bold tracking-tight text-on-surface">
          {t("welcome.title")}
        </h1>
        <p className="text-sm text-on-surface-variant">
          {t("welcome.description")}
        </p>
      </div>
      <Button href={routes.auth.login()} variant="primary">
        {t("welcome.signIn")}
      </Button>
    </main>
  );
}
