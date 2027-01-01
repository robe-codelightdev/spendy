"use client";

import { useTranslations } from "next-intl";
import { useActionState, useState } from "react";

import { FormMessage } from "@/shared/presentation/components/form-message";
import { TextField } from "@/shared/presentation/components/text-field";

import {
  requestPasswordResetAction,
  type RecoverActionState,
} from "./auth.actions";

const initialState: RecoverActionState = { status: "idle" };

export function RecoverForm() {
  const t = useTranslations("auth");
  const [email, setEmail] = useState("");
  const [state, formAction, isPending] = useActionState(
    requestPasswordResetAction,
    initialState,
  );

  const emailError =
    state.status === "error" ? state.fieldErrors?.email : undefined;
  const formError = state.status === "error" ? state.formError : undefined;

  return (
    <form action={formAction} noValidate className="flex flex-col gap-4">
      {state.status === "success" ? (
        <p
          role="status"
          className="rounded-md border border-primary/40 bg-primary-container/40 px-4 py-3 text-sm text-on-primary-container"
        >
          {t("recover.success")}
        </p>
      ) : null}
      <FormMessage
        message={formError ? t(`recover.errors.${formError}`) : undefined}
      />

      <TextField
        id="recover-email"
        name="email"
        type="email"
        label={t("recover.emailLabel")}
        autoComplete="email"
        inputMode="email"
        placeholder={t("recover.emailPlaceholder")}
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        disabled={isPending}
        error={emailError ? t(`recover.errors.${emailError}`) : undefined}
      />

      <button
        type="submit"
        disabled={isPending}
        className="inline-flex w-full items-center justify-center rounded-md bg-primary px-6 py-2.5 text-sm font-semibold text-on-primary transition-colors hover:bg-on-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isPending ? t("recover.submitting") : t("recover.submit")}
      </button>
    </form>
  );
}
