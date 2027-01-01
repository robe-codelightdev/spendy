import { beforeEach, describe, expect, it, vi } from "vitest";

import { AuthGatewayError } from "@/features/auth/domain/auth-gateway.error";
import { AuthenticationFailedError } from "@/features/auth/domain/authentication-failed.error";
import { AuthUser } from "@/features/auth/domain/auth-user.entity";
import { BaseCurrencyUnavailableError } from "@/features/auth/domain/base-currency-unavailable.error";
import { ProfileProvisioningError } from "@/features/auth/domain/profile-provisioning.error";
import { err, ok } from "@/shared/domain/result";
import { getRequestIdFromContext } from "@/shared/infrastructure/observability/request-context";

const {
  createAuthContainerMock,
  headersMock,
  loginExecuteMock,
  observabilityErrorMock,
  redirectMock,
} = vi.hoisted(() => {
  const loginExecuteMock = vi.fn();
  const createAuthContainerMock = vi.fn(async () => ({
    loginWithPasswordUseCase: { execute: loginExecuteMock },
  }));
  const observabilityErrorMock = vi.fn();
  const redirectMock = vi.fn((path: string): never => {
    throw new Error(`NEXT_REDIRECT:${path}`);
  });
  const headersMock = vi.fn();

  return {
    createAuthContainerMock,
    headersMock,
    loginExecuteMock,
    observabilityErrorMock,
    redirectMock,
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

vi.mock("@/shared/infrastructure/observability/default-observability", () => ({
  observability: {
    info: vi.fn(),
    warn: vi.fn(),
    error: observabilityErrorMock,
  },
}));

import {
  loginAction,
  type LoginActionState,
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
const INITIAL_STATE: LoginActionState = { status: "idle" };

function createFormData(fields: Record<string, string>): FormData {
  const formData = new FormData();
  for (const [key, value] of Object.entries(fields)) {
    formData.set(key, value);
  }
  return formData;
}

beforeEach(() => {
  createAuthContainerMock.mockClear();
  headersMock.mockReset();
  headersMock.mockResolvedValue(new Headers());
  loginExecuteMock.mockReset();
  observabilityErrorMock.mockReset();
  redirectMock.mockClear();
  loginExecuteMock.mockResolvedValue(ok(TEST_USER));
});

describe("loginAction", () => {
  it("redirects to the dashboard by default on success", async () => {
    await expect(
      loginAction(
        INITIAL_STATE,
        createFormData({
          email: "  person@example.com ",
          password: "secret-password",
        }),
      ),
    ).rejects.toThrow("NEXT_REDIRECT:/dashboard");

    expect(loginExecuteMock).toHaveBeenCalledWith({
      email: "person@example.com",
      password: "secret-password",
    });
    expect(redirectMock).toHaveBeenCalledWith("/dashboard");
  });

  it("runs the login use case within the request observability context", async () => {
    headersMock.mockResolvedValue(new Headers({ "x-request-id": "request-123" }));
    loginExecuteMock.mockImplementation(async () => {
      expect(getRequestIdFromContext()).toBe("request-123");
      return ok(TEST_USER);
    });

    await expect(
      loginAction(
        INITIAL_STATE,
        createFormData({
          email: "person@example.com",
          password: "secret-password",
        }),
      ),
    ).rejects.toThrow("NEXT_REDIRECT:/dashboard");

    expect(getRequestIdFromContext()).toBeUndefined();
  });

  it("honors a safe next path on success", async () => {
    await expect(
      loginAction(
        INITIAL_STATE,
        createFormData({
          email: "person@example.com",
          password: "secret-password",
          next: "/settings/catalogs?tab=x",
        }),
      ),
    ).rejects.toThrow("NEXT_REDIRECT:/settings/catalogs?tab=x");

    expect(redirectMock).toHaveBeenCalledWith("/settings/catalogs?tab=x");
  });

  it("falls back to the dashboard for an unsafe next path", async () => {
    await expect(
      loginAction(
        INITIAL_STATE,
        createFormData({
          email: "person@example.com",
          password: "secret-password",
          next: "https://evil.example",
        }),
      ),
    ).rejects.toThrow("NEXT_REDIRECT:/dashboard");

    expect(redirectMock).toHaveBeenCalledWith("/dashboard");
  });

  it("returns field errors without calling the use case for invalid input", async () => {
    const result = await loginAction(
      INITIAL_STATE,
      createFormData({ email: "invalid", password: "" }),
    );

    expect(result).toEqual({
      status: "error",
      fieldErrors: {
        email: "invalidEmail",
        password: "passwordRequired",
      },
    });
    expect(createAuthContainerMock).not.toHaveBeenCalled();
    expect(loginExecuteMock).not.toHaveBeenCalled();
    expect(redirectMock).not.toHaveBeenCalled();
  });

  it("maps authentication failures to invalid credentials", async () => {
    loginExecuteMock.mockResolvedValue(err(new AuthenticationFailedError()));

    const result = await loginAction(
      INITIAL_STATE,
      createFormData({
        email: "person@example.com",
        password: "wrong-password",
      }),
    );

    expect(result).toEqual({
      status: "error",
      formError: "invalidCredentials",
    });
    expect(redirectMock).not.toHaveBeenCalled();
  });

  it.each([
    new ProfileProvisioningError(),
    new BaseCurrencyUnavailableError(),
  ])("maps provisioning failures to account setup failure", async (error) => {
    loginExecuteMock.mockResolvedValue(err(error));

    const result = await loginAction(
      INITIAL_STATE,
      createFormData({
        email: "person@example.com",
        password: "secret-password",
      }),
    );

    expect(result).toEqual({
      status: "error",
      formError: "accountSetupFailed",
    });
    expect(redirectMock).not.toHaveBeenCalled();
  });

  it("maps gateway and invalid-user failures to a generic error", async () => {
    loginExecuteMock.mockResolvedValue(err(new AuthGatewayError()));

    const result = await loginAction(
      INITIAL_STATE,
      createFormData({
        email: "person@example.com",
        password: "secret-password",
      }),
    );

    expect(result).toEqual({ status: "error", formError: "generic" });
  });

  it("maps unexpected failures to a generic error without logging credentials", async () => {
    loginExecuteMock.mockRejectedValue(
      new Error("unexpected failure with super-secret-password"),
    );

    const result = await loginAction(
      INITIAL_STATE,
      createFormData({
        email: "person@example.com",
        password: "super-secret-password",
      }),
    );

    expect(result).toEqual({ status: "error", formError: "generic" });
    expect(observabilityErrorMock).toHaveBeenCalledWith("Auth action failed", {
      feature: "auth",
      operation: "login_action",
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
