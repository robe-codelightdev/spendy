"use client";

import { Eye, EyeOff } from "lucide-react";
import { useTranslations } from "next-intl";
import { useActionState, useState } from "react";

import { loginAction, type LoginActionState } from "./auth.actions";

const initialState: LoginActionState = { status: "idle" };

type LoginFormProps = {
  callbackErrorMessage: string | null;
  nextPath: string | null;
};

export function LoginForm({ callbackErrorMessage, nextPath }: LoginFormProps) {
  const t = useTranslations("auth");
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [state, formAction, isPending] = useActionState(
    loginAction,
    initialState,
  );

  const emailError =
    state.status === "error" ? state.fieldErrors?.email : undefined;
  const passwordError =
    state.status === "error" ? state.fieldErrors?.password : undefined;
  const formError = state.status === "error" ? state.formError : undefined;

  return (
    <form action={formAction} noValidate className="flex flex-col gap-4">
      {nextPath ? <input type="hidden" name="next" value={nextPath} /> : null}

      {callbackErrorMessage ? (
        <p
          role="alert"
          className="rounded-md border border-error/40 bg-error-container px-4 py-3 text-sm text-on-error-container"
        >
          {callbackErrorMessage}
        </p>
      ) : null}

      {formError ? (
        <p
          role="alert"
          className="rounded-md border border-error/40 bg-error-container px-4 py-3 text-sm text-on-error-container"
        >
          {t(`login.errors.${formError}`)}
        </p>
      ) : null}

      <div className="flex flex-col gap-1">
        <label
          htmlFor="login-email"
          className="text-xs font-medium text-on-surface-variant"
        >
          {t("login.emailLabel")}
        </label>
        <input
          id="login-email"
          name="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          placeholder={t("login.emailPlaceholder")}
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          disabled={isPending}
          aria-invalid={emailError ? true : undefined}
          aria-describedby={emailError ? "login-email-error" : undefined}
          className="w-full rounded-md border border-outline-variant bg-surface px-4 py-2 text-sm text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:outline-none disabled:opacity-60"
        />
        {emailError ? (
          <p id="login-email-error" className="text-xs text-error">
            {t(`login.errors.${emailError}`)}
          </p>
        ) : null}
      </div>

      <div className="flex flex-col gap-1">
        <label
          htmlFor="login-password"
          className="text-xs font-medium text-on-surface-variant"
        >
          {t("login.passwordLabel")}
        </label>
        <div className="relative flex items-center">
          <input
            id="login-password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            placeholder={t("login.passwordPlaceholder")}
            disabled={isPending}
            aria-invalid={passwordError ? true : undefined}
            aria-describedby={passwordError ? "login-password-error" : undefined}
            className="w-full rounded-md border border-outline-variant bg-surface px-4 py-2 pr-11 text-sm text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:outline-none disabled:opacity-60"
          />
          <button
            type="button"
            onClick={() => setShowPassword((current) => !current)}
            aria-label={
              showPassword ? t("login.hidePassword") : t("login.showPassword")
            }
            aria-pressed={showPassword}
            className="absolute right-2 flex h-8 w-8 items-center justify-center rounded-full text-on-surface-variant transition-colors hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            {showPassword ? (
              <EyeOff size={18} aria-hidden="true" />
            ) : (
              <Eye size={18} aria-hidden="true" />
            )}
          </button>
        </div>
        {passwordError ? (
          <p id="login-password-error" className="text-xs text-error">
            {t(`login.errors.${passwordError}`)}
          </p>
        ) : null}
      </div>

      <button
        type="submit"
        disabled={isPending}
        className="inline-flex w-full items-center justify-center rounded-md bg-primary px-6 py-2.5 text-sm font-semibold text-on-primary transition-colors hover:bg-on-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isPending ? t("login.submitting") : t("login.submit")}
      </button>
    </form>
  );
}
