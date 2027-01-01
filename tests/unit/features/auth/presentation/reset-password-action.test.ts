import { beforeEach, describe, expect, it, vi } from "vitest";

import { AuthGatewayError } from "@/features/auth/domain/auth-gateway.error";
import { AuthenticationFailedError } from "@/features/auth/domain/authentication-failed.error";
import { AuthUser } from "@/features/auth/domain/auth-user.entity";
import { ReauthenticationRequiredError } from "@/features/auth/domain/reauthentication-required.error";
import { SamePasswordError } from "@/features/auth/domain/same-password.error";
import { WeakPasswordError } from "@/features/auth/domain/weak-password.error";
import { err, ok } from "@/shared/domain/result";
import { getRequestIdFromContext } from "@/shared/infrastructure/observability/request-context";

const {
  createAuthContainerMock,
  getOptionalAuthenticatedUserMock,
  headersMock,
  logoutCurrentSessionExecuteMock,
  observabilityErrorMock,
  redirectMock,
  updatePasswordExecuteMock,
} = vi.hoisted(() => {
  const updatePasswordExecuteMock = vi.fn();
  const logoutCurrentSessionExecuteMock = vi.fn();
  const createAuthContainerMock = vi.fn(async () => ({
    updatePasswordUseCase: { execute: updatePasswordExecuteMock },
    logoutCurrentSessionUseCase: {
      execute: logoutCurrentSessionExecuteMock,
    },
  }));
  const getOptionalAuthenticatedUserMock = vi.fn();
  const observabilityErrorMock = vi.fn();
  const redirectMock = vi.fn((path: string): never => {
    throw new Error(`NEXT_REDIRECT:${path}`);
  });
  const headersMock = vi.fn();

  return {
    createAuthContainerMock,
    getOptionalAuthenticatedUserMock,
    headersMock,
    logoutCurrentSessionExecuteMock,
    observabilityErrorMock,
    redirectMock,
    updatePasswordExecuteMock,
  };
});

vi.mock("next/headers", () => ({
  headers: headersMock,
}));

vi.mock("next/navigation", () => ({
  redirect: redirectMock,
}));

vi.mock("@/features/auth/infrastructure/auth.container", () => ({
  createAuthContainer: createAuthContainerMock,
}));

vi.mock("@/features/auth/presentation/require-authenticated-user", () => ({
  getOptionalAuthenticatedUser: getOptionalAuthenticatedUserMock,
}));

vi.mock("@/shared/infrastructure/observability/default-observability", () => ({
  observability: {
    info: vi.fn(),
    warn: vi.fn(),
    error: observabilityErrorMock,
  },
}));

import {
  resetPasswordAction,
  type ResetPasswordActionState,
} from "@/features/auth/presentation/auth.actions";

function createTestUser(): AuthUser {
  const result = AuthUser.create({
    id: "550e8400-e29b-41d4-a716-446655440000",
    email: "person@example.com",
  });
  if (!result.ok) {
    throw new Error("Failed to create test user");
  }
  return result.value;
}

const TEST_USER = createTestUser();
const INITIAL_STATE: ResetPasswordActionState = { status: "idle" };

function createFormData(fields: Record<string, string>): FormData {
  const formData = new FormData();
  for (const [key, value] of Object.entries(fields)) {
    formData.set(key, value);
  }
  return formData;
}

beforeEach(() => {
  createAuthContainerMock.mockClear();
  getOptionalAuthenticatedUserMock.mockReset();
  getOptionalAuthenticatedUserMock.mockResolvedValue(TEST_USER);
  headersMock.mockReset();
  headersMock.mockResolvedValue(new Headers());
  logoutCurrentSessionExecuteMock.mockReset();
  logoutCurrentSessionExecuteMock.mockResolvedValue(ok(undefined));
  observabilityErrorMock.mockReset();
  redirectMock.mockClear();
  updatePasswordExecuteMock.mockReset();
  updatePasswordExecuteMock.mockResolvedValue(ok(undefined));
});

describe("resetPasswordAction", () => {
  it("updates the password, keeps the session, and redirects to the dashboard", async () => {
    await expect(
      resetPasswordAction(
        INITIAL_STATE,
        createFormData({
          newPassword: "new-secret",
          confirmPassword: "new-secret",
        }),
      ),
    ).rejects.toThrow("NEXT_REDIRECT:/dashboard");

    expect(updatePasswordExecuteMock).toHaveBeenCalledWith({
      password: "new-secret",
    });
    expect(redirectMock).toHaveBeenCalledWith("/dashboard");
  });

  it("runs the update use case within the request observability context", async () => {
    headersMock.mockResolvedValue(new Headers({ "x-request-id": "request-456" }));
    updatePasswordExecuteMock.mockImplementation(async () => {
      expect(getRequestIdFromContext()).toBe("request-456");
      return ok(undefined);
    });

    await expect(
      resetPasswordAction(
        INITIAL_STATE,
        createFormData({
          newPassword: "new-secret",
          confirmPassword: "new-secret",
        }),
      ),
    ).rejects.toThrow("NEXT_REDIRECT:/dashboard");

    expect(getRequestIdFromContext()).toBeUndefined();
  });

  it("returns field errors without checking the session or calling the use case for invalid input", async () => {
    const result = await resetPasswordAction(
      INITIAL_STATE,
      createFormData({
        newPassword: "new-secret",
        confirmPassword: "other-secret",
      }),
    );

    expect(result).toEqual({
      status: "error",
      fieldErrors: { confirmPassword: "passwordMismatch" },
    });
    expect(getOptionalAuthenticatedUserMock).not.toHaveBeenCalled();
    expect(createAuthContainerMock).not.toHaveBeenCalled();
    expect(updatePasswordExecuteMock).not.toHaveBeenCalled();
  });

  it("fails closed without invoking the use case when no verified session exists", async () => {
    getOptionalAuthenticatedUserMock.mockResolvedValue(null);

    const result = await resetPasswordAction(
      INITIAL_STATE,
      createFormData({
        newPassword: "new-secret",
        confirmPassword: "new-secret",
      }),
    );

    expect(result).toEqual({ status: "error", formError: "expiredLink" });
    expect(createAuthContainerMock).not.toHaveBeenCalled();
    expect(updatePasswordExecuteMock).not.toHaveBeenCalled();
    expect(redirectMock).not.toHaveBeenCalled();
  });

  it.each([
    [new WeakPasswordError(), "weakPassword"],
    [new SamePasswordError(), "samePassword"],
    [new ReauthenticationRequiredError(), "reauthenticationRequired"],
    [new AuthenticationFailedError(), "expiredLink"],
    [new AuthGatewayError(), "generic"],
  ] as const)(
    "maps update failures to %s",
    async (error, expectedFormError) => {
      updatePasswordExecuteMock.mockResolvedValue(err(error));

      const result = await resetPasswordAction(
        INITIAL_STATE,
        createFormData({
          newPassword: "new-secret",
          confirmPassword: "new-secret",
        }),
      );

      expect(result).toEqual({
        status: "error",
        formError: expectedFormError,
      });
      expect(redirectMock).not.toHaveBeenCalled();
      if (error instanceof ReauthenticationRequiredError) {
        expect(logoutCurrentSessionExecuteMock).toHaveBeenCalledTimes(1);
      } else {
        expect(logoutCurrentSessionExecuteMock).not.toHaveBeenCalled();
      }
    },
  );

  it("returns a generic error without offering the recovery link when clearing the current session fails", async () => {
    updatePasswordExecuteMock.mockResolvedValue(
      err(new ReauthenticationRequiredError()),
    );
    logoutCurrentSessionExecuteMock.mockResolvedValue(
      err(new AuthGatewayError()),
    );

    const result = await resetPasswordAction(
      INITIAL_STATE,
      createFormData({
        newPassword: "new-secret",
        confirmPassword: "new-secret",
      }),
    );

    expect(result).toEqual({ status: "error", formError: "generic" });
    expect(logoutCurrentSessionExecuteMock).toHaveBeenCalledTimes(1);
    expect(observabilityErrorMock).toHaveBeenCalledWith("Auth action failed", {
      feature: "auth",
      operation: "reset_password_reauth_sign_out",
      errorCode: "UNEXPECTED_ERROR",
    });
    expect(redirectMock).not.toHaveBeenCalled();
  });

  it("returns a generic error without leaking details when clearing the current session throws", async () => {
    updatePasswordExecuteMock.mockResolvedValue(
      err(new ReauthenticationRequiredError()),
    );
    logoutCurrentSessionExecuteMock.mockRejectedValue(
      new Error("sign-out failure with super-secret-password"),
    );

    const result = await resetPasswordAction(
      INITIAL_STATE,
      createFormData({
        newPassword: "super-secret-password",
        confirmPassword: "super-secret-password",
      }),
    );

    expect(result).toEqual({ status: "error", formError: "generic" });
    expect(JSON.stringify(observabilityErrorMock.mock.calls)).not.toContain(
      "super-secret-password",
    );
    expect(redirectMock).not.toHaveBeenCalled();
  });

  it("maps unexpected failures to a generic error without logging the password", async () => {
    updatePasswordExecuteMock.mockRejectedValue(
      new Error("unexpected failure with super-secret-password"),
    );

    const result = await resetPasswordAction(
      INITIAL_STATE,
      createFormData({
        newPassword: "super-secret-password",
        confirmPassword: "super-secret-password",
      }),
    );

    expect(result).toEqual({ status: "error", formError: "generic" });
    expect(observabilityErrorMock).toHaveBeenCalledWith("Auth action failed", {
      feature: "auth",
      operation: "reset_password_action",
      errorCode: "UNEXPECTED_ERROR",
    });
    expect(JSON.stringify(observabilityErrorMock.mock.calls)).not.toContain(
      "super-secret-password",
    );
    expect(JSON.stringify(observabilityErrorMock.mock.calls)).not.toContain(
      "unexpected failure",
    );
  });
});
