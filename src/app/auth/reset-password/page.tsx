import { ArrowLeft, LockKeyhole, ShieldAlert } from "lucide-react";
import Link from "next/link";
import { getTranslations } from "next-intl/server";

import { ResetPasswordForm } from "@/features/auth/presentation/reset-password-form";
import { getOptionalAuthenticatedUser } from "@/features/auth/presentation/require-authenticated-user";
import { routes } from "@/shared/presentation/routes";

export const instant = false;

export default async function ResetPasswordPage() {
  const user = await getOptionalAuthenticatedUser();
  const authTranslations = await getTranslations("auth");

  if (!user) {
    return (
      <section
        aria-label={authTranslations("resetPassword.expiredTitle")}
        className="w-full max-w-md rounded-lg border border-outline-variant bg-surface-container p-6 sm:p-8"
      >
        <div className="flex flex-col gap-1">
          <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-error-container/60 text-error">
            <ShieldAlert size={20} aria-hidden="true" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-on-surface">
            {authTranslations("resetPassword.expiredTitle")}
          </h1>
          <p className="text-sm text-on-surface-variant">
            {authTranslations("resetPassword.expiredDescription")}
          </p>
        </div>

        <Link
          href={routes.auth.recover()}
          className="mt-6 inline-flex w-full items-center justify-center rounded-md bg-primary px-6 py-2.5 text-sm font-semibold text-on-primary transition-colors hover:bg-on-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          {authTranslations("resetPassword.expiredCta")}
        </Link>

        <div className="mt-6 flex justify-center border-t border-outline-variant pt-4">
          <Link
            href={routes.auth.login()}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-on-surface-variant transition-colors hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <ArrowLeft size={16} aria-hidden="true" />
            {authTranslations("resetPassword.backToLogin")}
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section
      aria-label={authTranslations("resetPassword.title")}
      className="w-full max-w-md rounded-lg border border-outline-variant bg-surface-container p-6 sm:p-8"
    >
      <div className="mb-6 flex flex-col gap-1">
        <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-primary-container/60 text-primary">
          <LockKeyhole size={20} aria-hidden="true" />
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-on-surface">
          {authTranslations("resetPassword.title")}
        </h1>
        <p className="text-sm text-on-surface-variant">
          {authTranslations("resetPassword.subtitle")}
        </p>
      </div>

      <ResetPasswordForm />
    </section>
  );
}
