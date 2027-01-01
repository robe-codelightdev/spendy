"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import type { ZodError } from "zod";

import { isErr } from "@/shared/domain/result";
import { observability } from "@/shared/infrastructure/observability/default-observability";
import { runWithRequestContext } from "@/shared/infrastructure/observability/request-context";
import { REQUEST_ID_HEADER, resolveRequestId } from "@/shared/infrastructure/request-id";
import { routes } from "@/shared/presentation/routes";

import type { LoginWithPasswordOutput } from "../application/dtos/login-with-password.dto";
import type { LogoutOutput } from "../application/dtos/logout.dto";
import { AuthenticationFailedError } from "../domain/authentication-failed.error";
import { ProfileProvisioningError } from "../domain/profile-provisioning.error";
import { createAuthContainer } from "../infrastructure/auth.container";
import { loginSchema, type LoginFieldError } from "./login.schema";
import { resolveSafeRedirectPath } from "./safe-redirect-path";

export type LoginFormError =
  | "invalidCredentials"
  | "accountSetupFailed"
  | "generic";

export type LoginFieldErrors = Partial<
  Record<"email" | "password", LoginFieldError>
>;

export type LoginActionState = {
  status: "idle" | "error";
  fieldErrors?: LoginFieldErrors;
  formError?: LoginFormError;
};

export type LogoutActionState = {
  status: "idle" | "error";
};

const LOGIN_FIELD_ERRORS: ReadonlySet<string> = new Set<LoginFieldError>([
  "emailRequired",
  "invalidEmail",
  "passwordRequired",
  "passwordTooLong",
]);

function getFormValue(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

function extractFieldErrors(error: ZodError): LoginFieldErrors {
  const fieldErrors: LoginFieldErrors = {};

  for (const issue of error.issues) {
    const field = issue.path[0];
    if (
      (field === "email" || field === "password") &&
      LOGIN_FIELD_ERRORS.has(issue.message)
    ) {
      fieldErrors[field] = issue.message as LoginFieldError;
    }
  }

  return fieldErrors;
}

function resolveLoginFormError(error: unknown): LoginFormError {
  if (error instanceof AuthenticationFailedError) {
    return "invalidCredentials";
  }

  if (error instanceof ProfileProvisioningError) {
    return "accountSetupFailed";
  }

  return "generic";
}

function logUnexpectedFailure(operation: string, error: unknown): void {
  observability.error("Auth action failed", {
    feature: "auth",
    operation,
    errorName: error instanceof Error ? error.name : "UnknownError",
    errorMessage:
      error instanceof Error ? error.message : "Unexpected auth action failure",
  });
}

export async function loginAction(
  previousState: LoginActionState,
  formData: FormData,
): Promise<LoginActionState> {
  const requestHeaders = await headers();
  const requestId = resolveRequestId(requestHeaders.get(REQUEST_ID_HEADER));

  return runWithRequestContext(requestId, () =>
    executeLoginAction(previousState, formData),
  );
}

async function executeLoginAction(
  previousState: LoginActionState,
  formData: FormData,
): Promise<LoginActionState> {
  void previousState;

  const parsed = loginSchema.safeParse({
    email: getFormValue(formData, "email"),
    password: getFormValue(formData, "password"),
  });

  if (!parsed.success) {
    return {
      status: "error",
      fieldErrors: extractFieldErrors(parsed.error),
    };
  }

  let loginOutput: LoginWithPasswordOutput;
  try {
    const container = await createAuthContainer();
    loginOutput = await container.loginWithPasswordUseCase.execute(parsed.data);
  } catch (error) {
    logUnexpectedFailure("login_action", error);
    return { status: "error", formError: "generic" };
  }

  if (isErr(loginOutput)) {
    return {
      status: "error",
      formError: resolveLoginFormError(loginOutput.error),
    };
  }

  const rawNextPath = getFormValue(formData, "next");
  const nextPath = resolveSafeRedirectPath(
    rawNextPath.length > 0 ? rawNextPath : null,
  );
  redirect(nextPath);
}

export async function logoutAction(
  previousState: LogoutActionState,
  formData: FormData,
): Promise<LogoutActionState> {
  void previousState;
  void formData;

  let logoutOutput: LogoutOutput;
  try {
    const container = await createAuthContainer();
    logoutOutput = await container.logoutUseCase.execute();
  } catch (error) {
    logUnexpectedFailure("logout_action", error);
    return { status: "error" };
  }

  if (isErr(logoutOutput)) {
    return { status: "error" };
  }

  redirect(routes.auth.login());
}
