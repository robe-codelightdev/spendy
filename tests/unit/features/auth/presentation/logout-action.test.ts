import { beforeEach, describe, expect, it, vi } from "vitest";

import { AuthGatewayError } from "@/features/auth/domain/auth-gateway.error";
import { err, ok } from "@/shared/domain/result";

const {
  createAuthContainerMock,
  logoutExecuteMock,
  observabilityErrorMock,
  redirectMock,
} = vi.hoisted(() => {
  const logoutExecuteMock = vi.fn();
  const createAuthContainerMock = vi.fn(async () => ({
    logoutUseCase: { execute: logoutExecuteMock },
  }));
  const observabilityErrorMock = vi.fn();
  const redirectMock = vi.fn((path: string): never => {
    throw new Error(`NEXT_REDIRECT:${path}`);
  });

  return {
    createAuthContainerMock,
    logoutExecuteMock,
    observabilityErrorMock,
    redirectMock,
  };
});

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
  logoutAction,
  type LogoutActionState,
} from "@/features/auth/presentation/auth.actions";

const INITIAL_STATE: LogoutActionState = { status: "idle" };

beforeEach(() => {
  createAuthContainerMock.mockClear();
  logoutExecuteMock.mockReset();
  observabilityErrorMock.mockReset();
  redirectMock.mockClear();
  logoutExecuteMock.mockResolvedValue(ok(undefined));
});

describe("logoutAction", () => {
  it("redirects to login after a successful logout", async () => {
    await expect(
      logoutAction(INITIAL_STATE, new FormData()),
    ).rejects.toThrow("NEXT_REDIRECT:/auth/login");

    expect(logoutExecuteMock).toHaveBeenCalledTimes(1);
    expect(redirectMock).toHaveBeenCalledWith("/auth/login");
  });

  it("returns a safe error without redirecting when logout fails", async () => {
    logoutExecuteMock.mockResolvedValue(err(new AuthGatewayError()));

    const result = await logoutAction(INITIAL_STATE, new FormData());

    expect(result).toEqual({ status: "error" });
    expect(redirectMock).not.toHaveBeenCalled();
  });

  it("returns a safe error without internal details when logout throws", async () => {
    logoutExecuteMock.mockRejectedValue(
      new Error("provider token=secret-token failed"),
    );

    const result = await logoutAction(INITIAL_STATE, new FormData());

    expect(result).toEqual({ status: "error" });
    expect(JSON.stringify(result)).not.toContain("secret-token");
    expect(JSON.stringify(observabilityErrorMock.mock.calls)).not.toContain(
      "secret-token",
    );
    expect(redirectMock).not.toHaveBeenCalled();
    expect(observabilityErrorMock).toHaveBeenCalledWith("Auth action failed", {
      feature: "auth",
      operation: "logout_action",
      errorCode: "UNEXPECTED_ERROR",
    });
  });
});
