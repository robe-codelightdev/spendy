"use client";

import { useTranslations } from "next-intl";
import { useActionState } from "react";

import { Button } from "@/shared/presentation/components/button";
import { FormMessage } from "@/shared/presentation/components/form-message";
import { PasswordField } from "@/shared/presentation/components/password-field";
import { routes } from "@/shared/presentation/routes";

import {
  resetPasswordAction,
  type ResetPasswordActionState,
} from "./auth.actions";

const initialState: ResetPasswordActionState = { status: "idle" };

export function ResetPasswordForm() {
  const t = useTranslations("auth");
  const [state, formAction, isPending] = useActionState(
    resetPasswordAction,
    initialState,
  );

  const newPasswordError =
    state.status === "error" ? state.fieldErrors?.newPassword : undefined;
  const confirmPasswordError =
    state.status === "error" ? state.fieldErrors?.confirmPassword : undefined;
  const formError = state.status === "error" ? state.formError : undefined;
  const showRecoveryCta =
    formError === "expiredLink" || formError === "reauthenticationRequired";

  return (
    <form action={formAction} noValidate className="flex flex-col gap-4">
      <FormMessage
        message={
          formError ? t(`resetPassword.errors.${formError}`) : undefined
        }
      />

      {showRecoveryCta ? (
        <Button href={routes.auth.recover()} variant="primary" fullWidth>
          {t("resetPassword.expiredCta")}
        </Button>
      ) : null}

      <PasswordField
        id="reset-password-new"
        name="newPassword"
        label={t("resetPassword.newPasswordLabel")}
        autoComplete="new-password"
        placeholder={t("resetPassword.newPasswordPlaceholder")}
        disabled={isPending}
        error={
          newPasswordError
            ? t(`resetPassword.errors.${newPasswordError}`)
            : undefined
        }
      />

      <PasswordField
        id="reset-password-confirm"
        name="confirmPassword"
        label={t("resetPassword.confirmPasswordLabel")}
        autoComplete="new-password"
        placeholder={t("resetPassword.confirmPasswordPlaceholder")}
        disabled={isPending}
        error={
          confirmPasswordError
            ? t(`resetPassword.errors.${confirmPasswordError}`)
            : undefined
        }
      />

      <Button type="submit" disabled={isPending} variant="primary" fullWidth>
        {isPending
          ? t("resetPassword.submitting")
          : t("resetPassword.submit")}
      </Button>
    </form>
  );
}
