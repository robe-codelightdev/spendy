"use client";

import { useTranslations } from "next-intl";
import { useActionState } from "react";

import { Button } from "@/shared/presentation/components/button";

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
      <Button
        type="submit"
        disabled={isPending}
        variant="secondary"
        size="sm"
        fullWidth
        className="sm:w-auto hover:border-error hover:text-error"
      >
        {isPending ? t("logout.submitting") : t("logout.submit")}
      </Button>
      {state.status === "error" ? (
        <p role="alert" className="text-sm text-error">
          {t("logout.failed")}
        </p>
      ) : null}
    </form>
  );
}
