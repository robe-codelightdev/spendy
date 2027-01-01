"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import type { ZodError } from "zod";

import { isErr } from "@/shared/domain/result";
import { getAppOrigin } from "@/shared/infrastructure/app-url";
import { observability } from "@/shared/infrastructure/observability/default-observability";
import { runWithRequestContext } from "@/shared/infrastructure/observability/request-context";
import { REQUEST_ID_HEADER, resolveRequestId } from "@/shared/infrastructure/request-id";
import { routes } from "@/shared/presentation/routes";

import type { LoginWithPasswordOutput } from "../application/dtos/login-with-password.dto";
import type { LogoutOutput } from "../application/dtos/logout.dto";
import type { RequestPasswordResetOutput } from "../application/dtos/request-password-reset.dto";
import type { UpdatePasswordOutput } from "../application/dtos/update-password.dto";
import { AuthenticationFailedError } from "../domain/authentication-failed.error";
import { ProfileProvisioningError } from "../domain/profile-provisioning.error";
import { ReauthenticationRequiredError } from "../domain/reauthentication-required.error";
import { SamePasswordError } from "../domain/same-password.error";
import { WeakPasswordError } from "../domain/weak-password.error";
import { createAuthContainer } from "../infrastructure/auth.container";
import { loginSchema, type LoginFieldError } from "./login.schema";
import { buildPasswordRecoveryRedirectUrl } from "./password-recovery-redirect";
import {
  recoverSchema,
  type RecoverFieldError,
} from "./recover.schema";
import { getOptionalAuthenticatedUser } from "./require-authenticated-user";
import {
  resetPasswordSchema,
  type ResetPasswordFieldError,
} from "./reset-password.schema";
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

export type RecoverFormError = "generic";

export type RecoverFieldErrors = Partial<Record<"email", RecoverFieldError>>;

export type RecoverActionState = {
  status: "idle" | "error" | "success";
  fieldErrors?: RecoverFieldErrors;
  formError?: RecoverFormError;
};

export type ResetPasswordFormError =
  | "weakPassword"
  | "samePassword"
  | "expiredLink"
  | "reauthenticationRequired"
  | "generic";

export type ResetPasswordFieldErrors = Partial<
  Record<"newPassword" | "confirmPassword", ResetPasswordFieldError>
>;

export type ResetPasswordActionState = {
  status: "idle" | "error";
  fieldErrors?: ResetPasswordFieldErrors;
  formError?: ResetPasswordFormError;
};

const LOGIN_FIELD_ERRORS: ReadonlySet<string> = new Set<LoginFieldError>([
  "emailRequired",
  "invalidEmail",
  "passwordRequired",
  "passwordTooLong",
]);

const RECOVER_FIELD_ERRORS: ReadonlySet<string> = new Set<RecoverFieldError>([
  "emailRequired",
  "invalidEmail",
]);

const RESET_PASSWORD_FIELD_ERRORS: ReadonlySet<string> =
  new Set<ResetPasswordFieldError>([
    "newPasswordRequired",
    "newPasswordTooLong",
    "confirmPasswordRequired",
    "confirmPasswordTooLong",
    "passwordMismatch",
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

function resolveResetPasswordFormError(
  error: unknown,
): ResetPasswordFormError {
  if (error instanceof WeakPasswordError) {
    return "weakPassword";
  }

  if (error instanceof SamePasswordError) {
    return "samePassword";
  }

  if (error instanceof ReauthenticationRequiredError) {
    return "reauthenticationRequired";
  }

  if (error instanceof AuthenticationFailedError) {
    return "expiredLink";
  }

  return "generic";
}

function extractRecoverFieldErrors(error: ZodError): RecoverFieldErrors {
  const fieldErrors: RecoverFieldErrors = {};

  for (const issue of error.issues) {
    if (
      issue.path[0] === "email" &&
      RECOVER_FIELD_ERRORS.has(issue.message)
    ) {
      fieldErrors.email = issue.message as RecoverFieldError;
    }
  }

  return fieldErrors;
}

function extractResetPasswordFieldErrors(
  error: ZodError,
): ResetPasswordFieldErrors {
  const fieldErrors: ResetPasswordFieldErrors = {};

  for (const issue of error.issues) {
    const field = issue.path[0];
    if (
      (field === "newPassword" || field === "confirmPassword") &&
      RESET_PASSWORD_FIELD_ERRORS.has(issue.message)
    ) {
      fieldErrors[field] = issue.message as ResetPasswordFieldError;
    }
  }

  return fieldErrors;
}

function logUnexpectedFailure(operation: string): void {
  observability.error("Auth action failed", {
    feature: "auth",
    operation,
    errorCode: "UNEXPECTED_ERROR",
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
  } catch {
    logUnexpectedFailure("login_action");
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

export async function requestPasswordResetAction(
  previousState: RecoverActionState,
  formData: FormData,
): Promise<RecoverActionState> {
  const requestHeaders = await headers();
  const requestId = resolveRequestId(requestHeaders.get(REQUEST_ID_HEADER));

  return runWithRequestContext(requestId, () =>
    executeRequestPasswordResetAction(previousState, formData),
  );
}

async function executeRequestPasswordResetAction(
  previousState: RecoverActionState,
  formData: FormData,
): Promise<RecoverActionState> {
  void previousState;

  const parsed = recoverSchema.safeParse({
    email: getFormValue(formData, "email"),
  });

  if (!parsed.success) {
    return {
      status: "error",
      fieldErrors: extractRecoverFieldErrors(parsed.error),
    };
  }

  let resetOutput: RequestPasswordResetOutput;
  try {
    const appOrigin = getAppOrigin();
    const redirectTo = buildPasswordRecoveryRedirectUrl(appOrigin);
    const container = await createAuthContainer();
    resetOutput = await container.requestPasswordResetUseCase.execute({
      email: parsed.data.email,
      redirectTo,
    });
  } catch {
    logUnexpectedFailure("request_password_reset_action");
    return { status: "error", formError: "generic" };
  }

  if (isErr(resetOutput)) {
    return { status: "error", formError: "generic" };
  }

  return { status: "success" };
}

export async function resetPasswordAction(
  previousState: ResetPasswordActionState,
  formData: FormData,
): Promise<ResetPasswordActionState> {
  const requestHeaders = await headers();
  const requestId = resolveRequestId(requestHeaders.get(REQUEST_ID_HEADER));

  return runWithRequestContext(requestId, () =>
    executeResetPasswordAction(previousState, formData),
  );
}

async function executeResetPasswordAction(
  previousState: ResetPasswordActionState,
  formData: FormData,
): Promise<ResetPasswordActionState> {
  void previousState;

  const parsed = resetPasswordSchema.safeParse({
    newPassword: getFormValue(formData, "newPassword"),
    confirmPassword: getFormValue(formData, "confirmPassword"),
  });

  if (!parsed.success) {
    return {
      status: "error",
      fieldErrors: extractResetPasswordFieldErrors(parsed.error),
    };
  }

  const user = await getOptionalAuthenticatedUser();
  if (!user) {
    return { status: "error", formError: "expiredLink" };
  }

  let updateOutput: UpdatePasswordOutput;
  let container: Awaited<ReturnType<typeof createAuthContainer>>;
  try {
    container = await createAuthContainer();
    updateOutput = await container.updatePasswordUseCase.execute({
      password: parsed.data.newPassword,
    });
  } catch {
    logUnexpectedFailure("reset_password_action");
    return { status: "error", formError: "generic" };
  }

  if (isErr(updateOutput)) {
    if (updateOutput.error instanceof ReauthenticationRequiredError) {
      try {
        const signOutOutput =
          await container.logoutCurrentSessionUseCase.execute();
        if (isErr(signOutOutput)) {
          logUnexpectedFailure("reset_password_reauth_sign_out");
          return { status: "error", formError: "generic" };
        }
      } catch {
        logUnexpectedFailure("reset_password_reauth_sign_out");
        return { status: "error", formError: "generic" };
      }

      return { status: "error", formError: "reauthenticationRequired" };
    }

    return {
      status: "error",
      formError: resolveResetPasswordFormError(updateOutput.error),
    };
  }

  redirect(routes.dashboard());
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
  } catch {
    logUnexpectedFailure("logout_action");
    return { status: "error" };
  }

  if (isErr(logoutOutput)) {
    return { status: "error" };
  }

  redirect(routes.auth.login());
}
