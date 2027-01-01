"use client";

import { useTranslations } from "next-intl";
import Link from "next/link";
import { useActionState } from "react";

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
        <Link
          href={routes.auth.recover()}
          className="inline-flex w-full items-center justify-center rounded-md bg-primary px-6 py-2.5 text-sm font-semibold text-on-primary transition-colors hover:bg-on-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          {t("resetPassword.expiredCta")}
        </Link>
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

      <button
        type="submit"
        disabled={isPending}
        className="inline-flex w-full items-center justify-center rounded-md bg-primary px-6 py-2.5 text-sm font-semibold text-on-primary transition-colors hover:bg-on-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isPending
          ? t("resetPassword.submitting")
          : t("resetPassword.submit")}
      </button>
    </form>
  );
}
