"use client";

import { useTranslations } from "next-intl";
import Link from "next/link";
import { useActionState, useState } from "react";

import { FormMessage } from "@/shared/presentation/components/form-message";
import { PasswordField } from "@/shared/presentation/components/password-field";
import { TextField } from "@/shared/presentation/components/text-field";
import { routes } from "@/shared/presentation/routes";

import { loginAction, type LoginActionState } from "./auth.actions";

const initialState: LoginActionState = { status: "idle" };

type LoginFormProps = {
  callbackErrorMessage: string | null;
  nextPath: string | null;
};

export function LoginForm({ callbackErrorMessage, nextPath }: LoginFormProps) {
  const t = useTranslations("auth");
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

      <FormMessage message={callbackErrorMessage} />
      <FormMessage
        message={formError ? t(`login.errors.${formError}`) : undefined}
      />

      <TextField
        id="login-email"
        name="email"
        type="email"
        label={t("login.emailLabel")}
        autoComplete="email"
        inputMode="email"
        placeholder={t("login.emailPlaceholder")}
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        disabled={isPending}
        error={emailError ? t(`login.errors.${emailError}`) : undefined}
      />

      <PasswordField
        id="login-password"
        name="password"
        label={t("login.passwordLabel")}
        autoComplete="current-password"
        placeholder={t("login.passwordPlaceholder")}
        disabled={isPending}
        error={passwordError ? t(`login.errors.${passwordError}`) : undefined}
      />

      <div className="flex justify-end">
        <Link
          href={routes.auth.recover()}
          className="text-sm font-semibold text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          {t("login.forgotPassword")}
        </Link>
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
