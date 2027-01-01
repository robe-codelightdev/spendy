import { getTranslations } from "next-intl/server";

import { parseAuthCallbackErrorCode } from "@/features/auth/presentation/auth-callback-error-code";
import { LoginForm } from "@/features/auth/presentation/login-form";
import { redirectAuthenticatedVisitor } from "@/features/auth/presentation/redirect-authenticated-visitor";
import { resolveSafeInternalPath } from "@/features/auth/presentation/safe-redirect-path";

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
    <section
      aria-label={authTranslations("login.title")}
      className="w-full max-w-md rounded-lg border border-outline-variant bg-surface-container p-6 sm:p-8"
    >
      <div className="mb-6 flex flex-col items-center gap-2 text-center">
        <div className="flex items-center gap-1">
          <svg
            width="24"
            height="28"
            viewBox="0 0 24 28"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
            className="shrink-0"
          >
            <path
              d="M12 1.5V4.8M12 23.2V26.5M17.2 8.2C17.2 6.1 14.9 4.8 12 4.8C8.9 4.8 6.8 6.3 6.8 8.6C6.8 11.1 9.1 12.1 12.3 12.9C15.5 13.7 17.6 14.8 17.6 17.7C17.6 20.3 15.2 22.2 12 22.2C8.7 22.2 6.4 20.5 6.4 18"
              stroke="currentColor"
              strokeWidth="2.75"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="text-primary"
            />
          </svg>
          <span className="text-2xl font-bold tracking-tight text-on-surface">
            {commonTranslations("brandName")}
          </span>
        </div>
        <h1 className="sr-only">{authTranslations("login.title")}</h1>
        <p className="text-sm text-on-surface-variant">
          {authTranslations("login.subtitle")}
        </p>
      </div>

      <LoginForm
        callbackErrorMessage={callbackErrorMessage}
        nextPath={safeNext}
      />
    </section>
  );
}
