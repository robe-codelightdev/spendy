"use client";

import { useTranslations } from "next-intl";
import { useActionState, useState } from "react";

import { Button } from "@/shared/presentation/components/button";
import { FormMessage } from "@/shared/presentation/components/form-message";
import { PasswordField } from "@/shared/presentation/components/password-field";
import { TextField } from "@/shared/presentation/components/text-field";
import { TextLink } from "@/shared/presentation/components/text-link";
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
        <TextLink href={routes.auth.recover()}>
          {t("login.forgotPassword")}
        </TextLink>
      </div>

      <Button type="submit" disabled={isPending} variant="primary" fullWidth>
        {isPending ? t("login.submitting") : t("login.submit")}
      </Button>
    </form>
  );
}
