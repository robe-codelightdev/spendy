import { ArrowLeft, KeyRound } from "lucide-react";
import Link from "next/link";
import { getTranslations } from "next-intl/server";

import { RecoverForm } from "@/features/auth/presentation/recover-form";
import { redirectAuthenticatedVisitor } from "@/features/auth/presentation/redirect-authenticated-visitor";
import { routes } from "@/shared/presentation/routes";

export const instant = false;

export default async function RecoverPage() {
  await redirectAuthenticatedVisitor();

  const authTranslations = await getTranslations("auth");

  return (
    <section
      aria-label={authTranslations("recover.title")}
      className="w-full max-w-md rounded-lg border border-outline-variant bg-surface-container p-6 sm:p-8"
    >
      <div className="mb-6 flex flex-col gap-1">
        <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-primary-container/60 text-primary">
          <KeyRound size={20} aria-hidden="true" />
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-on-surface">
          {authTranslations("recover.title")}
        </h1>
        <p className="text-sm text-on-surface-variant">
          {authTranslations("recover.subtitle")}
        </p>
      </div>

      <RecoverForm />

      <div className="mt-6 flex justify-center border-t border-outline-variant pt-4">
        <Link
          href={routes.auth.login()}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-on-surface-variant transition-colors hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          {authTranslations("recover.backToLogin")}
        </Link>
      </div>
    </section>
  );
}
