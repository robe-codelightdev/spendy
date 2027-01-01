"use client";

import { useTranslations } from "next-intl";
import { useActionState } from "react";

import { logoutAction, type LogoutActionState } from "./auth.actions";

const initialState: LogoutActionState = { status: "idle" };

export function LogoutForm() {
  const t = useTranslations("auth");
  const [state, formAction, isPending] = useActionState(
    logoutAction,
    initialState,
  );

  return (
    <form action={formAction} className="flex flex-col gap-2">
      <button
        type="submit"
        disabled={isPending}
        className="inline-flex w-full items-center justify-center rounded-md border border-outline-variant bg-surface-container px-4 py-2 text-sm font-semibold text-on-surface transition-colors hover:border-error hover:text-error focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
      >
        {isPending ? t("logout.submitting") : t("logout.submit")}
      </button>
      {state.status === "error" ? (
        <p role="alert" className="text-sm text-error">
          {t("logout.failed")}
        </p>
      ) : null}
    </form>
  );
}
