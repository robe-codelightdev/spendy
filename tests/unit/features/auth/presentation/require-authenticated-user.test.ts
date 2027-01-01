import { beforeEach, describe, expect, it, vi } from "vitest";

import { AuthGatewayError } from "@/features/auth/domain/auth-gateway.error";
import { AuthUser } from "@/features/auth/domain/auth-user.entity";
import { err, ok } from "@/shared/domain/result";

const {
  cacheMock,
  cacheMemo,
  createAuthContainerMock,
  useCaseExecuteMock,
  redirectMock,
} = vi.hoisted(() => {
  const cacheMemo = new Map<unknown, Map<string, unknown>>();
  const cacheMock = vi.fn((fn: (...args: unknown[]) => unknown) => {
    return (...args: unknown[]) => {
      const key = JSON.stringify(args);
      let functionMemo = cacheMemo.get(fn);
      if (!functionMemo) {
        functionMemo = new Map<string, unknown>();
        cacheMemo.set(fn, functionMemo);
      }
      if (!functionMemo.has(key)) {
        functionMemo.set(key, fn(...args));
      }
      return functionMemo.get(key);
    };
  });
  const useCaseExecuteMock = vi.fn();
  const createAuthContainerMock = vi.fn();
  const redirectMock = vi.fn((path: string): never => {
    throw new Error(`NEXT_REDIRECT:${path}`);
  });

  return {
    cacheMock,
    cacheMemo,
    createAuthContainerMock,
    useCaseExecuteMock,
    redirectMock,
  };
});

vi.mock("react", () => ({
  cache: cacheMock,
}));

vi.mock("next/navigation", () => ({
  redirect: redirectMock,
}));

vi.mock("@/features/auth/infrastructure/auth.container", () => ({
  createAuthContainer: createAuthContainerMock,
}));

import {
  getOptionalAuthenticatedUser,
  requireAuthenticatedUser,
} from "@/features/auth/presentation/require-authenticated-user";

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

beforeEach(() => {
  cacheMemo.clear();
  useCaseExecuteMock.mockReset();
  redirectMock.mockClear();
  createAuthContainerMock.mockReset();
  createAuthContainerMock.mockResolvedValue({
    getAuthenticatedUserUseCase: { execute: useCaseExecuteMock },
  });
});

describe("requireAuthenticatedUser", () => {
  it("returns the verified user without redirecting", async () => {
    useCaseExecuteMock.mockResolvedValue(ok(TEST_USER));

    const user = await requireAuthenticatedUser("/dashboard");

    expect(user).toBe(TEST_USER);
    expect(redirectMock).not.toHaveBeenCalled();
  });

  it("redirects to login with the encoded requested path when no session exists", async () => {
    useCaseExecuteMock.mockResolvedValue(ok(null));

    await expect(
      requireAuthenticatedUser("/dashboard?tab=x"),
    ).rejects.toThrow(
      "NEXT_REDIRECT:/auth/login?next=%2Fdashboard%3Ftab%3Dx",
    );
    expect(redirectMock).toHaveBeenCalledWith(
      "/auth/login?next=%2Fdashboard%3Ftab%3Dx",
    );
  });

  it("fails closed when the lookup returns an error", async () => {
    useCaseExecuteMock.mockResolvedValue(err(new AuthGatewayError()));

    await expect(requireAuthenticatedUser("/settings")).rejects.toThrow(
      "NEXT_REDIRECT:/auth/login?next=%2Fsettings",
    );
    expect(redirectMock).toHaveBeenCalledWith(
      "/auth/login?next=%2Fsettings",
    );
  });

  it("fails closed when the lookup throws", async () => {
    useCaseExecuteMock.mockRejectedValue(new Error("lookup failed"));

    await expect(requireAuthenticatedUser(null)).rejects.toThrow(
      "NEXT_REDIRECT:/auth/login",
    );
    expect(redirectMock).toHaveBeenCalledWith("/auth/login");
  });

  it("redirects without next when path metadata is missing", async () => {
    useCaseExecuteMock.mockResolvedValue(ok(null));

    await expect(requireAuthenticatedUser()).rejects.toThrow(
      "NEXT_REDIRECT:/auth/login",
    );
    expect(redirectMock).toHaveBeenCalledWith("/auth/login");
  });

  it.each([
    "https://evil.example/dashboard",
    "//evil.example",
    "/\\evil.example",
    "/auth/callback",
  ])("omits unsafe next path %j", async (unsafePath) => {
    useCaseExecuteMock.mockResolvedValue(ok(null));

    await expect(requireAuthenticatedUser(unsafePath)).rejects.toThrow(
      "NEXT_REDIRECT:/auth/login",
    );
    expect(redirectMock).toHaveBeenCalledWith("/auth/login");
  });

  it("reuses one authenticated-user lookup per render", async () => {
    useCaseExecuteMock.mockResolvedValue(ok(TEST_USER));

    await requireAuthenticatedUser("/dashboard");
    await requireAuthenticatedUser("/dashboard");

    expect(useCaseExecuteMock).toHaveBeenCalledTimes(1);
  });
});

describe("getOptionalAuthenticatedUser", () => {
  it("returns the verified user", async () => {
    useCaseExecuteMock.mockResolvedValue(ok(TEST_USER));

    await expect(getOptionalAuthenticatedUser()).resolves.toBe(TEST_USER);
  });

  it("returns null when no session exists", async () => {
    useCaseExecuteMock.mockResolvedValue(ok(null));

    await expect(getOptionalAuthenticatedUser()).resolves.toBeNull();
  });

  it("returns null when the lookup fails", async () => {
    useCaseExecuteMock.mockResolvedValue(err(new AuthGatewayError()));

    await expect(getOptionalAuthenticatedUser()).resolves.toBeNull();
  });

  it("returns null when the lookup throws", async () => {
    useCaseExecuteMock.mockRejectedValue(new Error("lookup failed"));

    await expect(getOptionalAuthenticatedUser()).resolves.toBeNull();
  });
});
