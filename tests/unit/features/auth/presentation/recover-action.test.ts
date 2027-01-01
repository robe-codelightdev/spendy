import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { AuthGatewayError } from "@/features/auth/domain/auth-gateway.error";
import { err, ok } from "@/shared/domain/result";
import { getRequestIdFromContext } from "@/shared/infrastructure/observability/request-context";

const {
  createAuthContainerMock,
  headersMock,
  observabilityErrorMock,
  requestPasswordResetExecuteMock,
} = vi.hoisted(() => {
  const requestPasswordResetExecuteMock = vi.fn();
  const createAuthContainerMock = vi.fn(async () => ({
    requestPasswordResetUseCase: { execute: requestPasswordResetExecuteMock },
  }));
  const observabilityErrorMock = vi.fn();
  const headersMock = vi.fn();

  return {
    createAuthContainerMock,
    headersMock,
    observabilityErrorMock,
    requestPasswordResetExecuteMock,
  };
});

vi.mock("next/headers", () => ({
  headers: headersMock,
}));

vi.mock("next/navigation", () => ({
  redirect: vi.fn(),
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
  requestPasswordResetAction,
  type RecoverActionState,
} from "@/features/auth/presentation/auth.actions";

const INITIAL_STATE: RecoverActionState = { status: "idle" };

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
  observabilityErrorMock.mockReset();
  requestPasswordResetExecuteMock.mockReset();
  requestPasswordResetExecuteMock.mockResolvedValue(ok(undefined));
  vi.stubEnv("APP_URL", "https://spendy.example");
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("requestPasswordResetAction", () => {
  it("sends the recovery email with the callback redirect target", async () => {
    const result = await requestPasswordResetAction(
      INITIAL_STATE,
      createFormData({ email: "  person@example.com  " }),
    );

    expect(result).toEqual({ status: "success" });
    expect(requestPasswordResetExecuteMock).toHaveBeenCalledWith({
      email: "person@example.com",
      redirectTo:
        "https://spendy.example/auth/callback?next=%2Fauth%2Freset-password",
    });
  });

  it("runs the recovery use case within the request observability context", async () => {
    headersMock.mockResolvedValue(new Headers({ "x-request-id": "request-123" }));
    requestPasswordResetExecuteMock.mockImplementation(async () => {
      expect(getRequestIdFromContext()).toBe("request-123");
      return ok(undefined);
    });

    const result = await requestPasswordResetAction(
      INITIAL_STATE,
      createFormData({ email: "person@example.com" }),
    );

    expect(result).toEqual({ status: "success" });
    expect(getRequestIdFromContext()).toBeUndefined();
  });

  it("returns field errors without calling the use case for invalid input", async () => {
    const result = await requestPasswordResetAction(
      INITIAL_STATE,
      createFormData({ email: "invalid" }),
    );

    expect(result).toEqual({
      status: "error",
      fieldErrors: { email: "invalidEmail" },
    });
    expect(createAuthContainerMock).not.toHaveBeenCalled();
    expect(requestPasswordResetExecuteMock).not.toHaveBeenCalled();
  });

  it("maps gateway failures to a generic error", async () => {
    requestPasswordResetExecuteMock.mockResolvedValue(err(new AuthGatewayError()));

    const result = await requestPasswordResetAction(
      INITIAL_STATE,
      createFormData({ email: "person@example.com" }),
    );

    expect(result).toEqual({ status: "error", formError: "generic" });
  });

  it("returns a generic error when APP_URL is missing without calling the use case", async () => {
    vi.stubEnv("APP_URL", "");

    const result = await requestPasswordResetAction(
      INITIAL_STATE,
      createFormData({ email: "person@example.com" }),
    );

    expect(result).toEqual({ status: "error", formError: "generic" });
    expect(createAuthContainerMock).not.toHaveBeenCalled();
    expect(requestPasswordResetExecuteMock).not.toHaveBeenCalled();
    expect(observabilityErrorMock).toHaveBeenCalledWith("Auth action failed", {
      feature: "auth",
      operation: "request_password_reset_action",
      errorCode: "UNEXPECTED_ERROR",
    });
  });

  it("maps unexpected failures to a generic error without logging the email", async () => {
    requestPasswordResetExecuteMock.mockRejectedValue(
      new Error("unexpected failure for person@example.com"),
    );

    const result = await requestPasswordResetAction(
      INITIAL_STATE,
      createFormData({ email: "person@example.com" }),
    );

    expect(result).toEqual({ status: "error", formError: "generic" });
    expect(observabilityErrorMock).toHaveBeenCalledWith("Auth action failed", {
      feature: "auth",
      operation: "request_password_reset_action",
      errorCode: "UNEXPECTED_ERROR",
    });
    expect(JSON.stringify(observabilityErrorMock.mock.calls)).not.toContain(
      "person@example.com",
    );
    expect(JSON.stringify(observabilityErrorMock.mock.calls)).not.toContain(
      "unexpected failure",
    );
  });
});
