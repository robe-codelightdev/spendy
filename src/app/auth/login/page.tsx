import { getTranslations } from "next-intl/server";

import { parseAuthCallbackErrorCode } from "@/features/auth/presentation/auth-callback-error-code";
import { AuthCard } from "@/features/auth/presentation/auth-card";
import { LoginForm } from "@/features/auth/presentation/login-form";
import { redirectAuthenticatedVisitor } from "@/features/auth/presentation/redirect-authenticated-visitor";
import { resolveSafeInternalPath } from "@/features/auth/presentation/safe-redirect-path";
import { BrandLogo } from "@/shared/presentation/components/brand-logo";

export const instant = false;

type LoginPageProps = {
  searchParams: Promise<{
    error?: string | string[];
    next?: string | string[];
  }>;
};

export default async function LoginPage({ searchParams }: LoginPageProps) {
  await redirectAuthenticatedVisitor();

  const params = await searchParams;
  const [authTranslations, commonTranslations] = await Promise.all([
    getTranslations("auth"),
    getTranslations("common"),
  ]);

  const hasErrorParameter = params.error !== undefined;
  const rawError = typeof params.error === "string" ? params.error : undefined;
  const errorCode = parseAuthCallbackErrorCode(rawError);
  const callbackErrorMessage = !hasErrorParameter
    ? null
    : rawError !== undefined && errorCode
      ? authTranslations(`callbackErrors.${errorCode}`)
      : authTranslations("callbackErrors.generic");
  const rawNext = typeof params.next === "string" ? params.next : null;
  const safeNext = resolveSafeInternalPath(rawNext);

  return (
    <AuthCard label={authTranslations("login.title")}>
      <div className="mb-6 flex flex-col items-center gap-2 text-center">
        <BrandLogo label={commonTranslations("brandName")} />
        <h1 className="sr-only">{authTranslations("login.title")}</h1>
        <p className="text-sm text-on-surface-variant">
          {authTranslations("login.subtitle")}
        </p>
      </div>

      <LoginForm
        callbackErrorMessage={callbackErrorMessage}
        nextPath={safeNext}
      />
    </AuthCard>
  );
}
