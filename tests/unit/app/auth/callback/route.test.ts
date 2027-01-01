import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { AuthGatewayError } from "@/features/auth/domain/auth-gateway.error";
import { AuthenticationFailedError } from "@/features/auth/domain/authentication-failed.error";
import { BaseCurrencyUnavailableError } from "@/features/auth/domain/base-currency-unavailable.error";
import { InvalidAuthUserError } from "@/features/auth/domain/invalid-auth-user.error";
import { ProfileProvisioningError } from "@/features/auth/domain/profile-provisioning.error";
import { err, ok } from "@/shared/domain/result";
import { getRequestIdFromContext } from "@/shared/infrastructure/observability/request-context";

const { createAuthContainerMock, completeAuthCallbackExecuteMock, observabilityErrorMock } =
  vi.hoisted(() => {
    const completeAuthCallbackExecuteMock = vi.fn();
    const createAuthContainerMock = vi.fn(async () => ({
      completeAuthCallbackUseCase: {
        execute: completeAuthCallbackExecuteMock,
      },
    }));
    const observabilityErrorMock = vi.fn();

    return {
      createAuthContainerMock,
      completeAuthCallbackExecuteMock,
      observabilityErrorMock,
    };
  });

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

import { GET } from "@/app/auth/callback/route";

const USER = {
  id: "550e8400-e29b-41d4-a716-446655440000",
  email: "person@example.com",
};

function createCallbackRequest(query: string): NextRequest {
  return new NextRequest(`https://spendy.example/auth/callback${query}`);
}

function getLocation(response: Response): string | null {
  return response.headers.get("location");
}

beforeEach(() => {
  createAuthContainerMock.mockClear();
  completeAuthCallbackExecuteMock.mockReset();
  observabilityErrorMock.mockReset();
  completeAuthCallbackExecuteMock.mockResolvedValue(ok(USER));
});

describe("GET /auth/callback", () => {
  it("exchanges the code and redirects to a safe next path", async () => {
    const response = await GET(
      createCallbackRequest("?code=auth-code&next=%2Freset-password%3Fsource%3Demail"),
    );

    expect(createAuthContainerMock).toHaveBeenCalledTimes(1);
    expect(completeAuthCallbackExecuteMock).toHaveBeenCalledWith({ code: "auth-code" });
    expect(response.status).toBe(307);
    expect(getLocation(response)).toBe(
      "https://spendy.example/reset-password?source=email",
    );
    expect(observabilityErrorMock).not.toHaveBeenCalled();
  });

  it("redirects to dashboard when next is missing", async () => {
    const response = await GET(createCallbackRequest("?code=auth-code"));

    expect(getLocation(response)).toBe("https://spendy.example/dashboard");
  });

  it("runs the callback use case within the request observability context", async () => {
    let observedRequestId: string | undefined;
    completeAuthCallbackExecuteMock.mockImplementation(async () => {
      observedRequestId = getRequestIdFromContext();
      return ok(USER);
    });
    const request = new NextRequest(
      "https://spendy.example/auth/callback?code=auth-code",
      { headers: { "x-request-id": "request-123" } },
    );

    await GET(request);

    expect(observedRequestId).toBe("request-123");
    expect(getRequestIdFromContext()).toBeUndefined();
  });

  it.each([
    "https%3A%2F%2Fevil.example",
    "%2F%2Fevil.example",
    "%2F%5Cevil.example",
    "%2Fauth%2Fcallback",
    "%2Ffoo%2F..%2Fauth%2Fcallback",
    "%2F..%2F%2Fevil.example",
  ])("falls back to dashboard for unsafe next %s", async (next) => {
    const response = await GET(
      createCallbackRequest(`?code=auth-code&next=${next}`),
    );

    expect(getLocation(response)).toBe("https://spendy.example/dashboard");
  });

  it("reports missing code without invoking the use case", async () => {
    const response = await GET(createCallbackRequest("?next=%2Freset-password"));

    expect(createAuthContainerMock).not.toHaveBeenCalled();
    expect(completeAuthCallbackExecuteMock).not.toHaveBeenCalled();
    expect(getLocation(response)).toBe(
      "https://spendy.example/auth/login?error=missing_code",
    );
    expect(observabilityErrorMock).toHaveBeenCalledWith("Auth callback failed", {
      feature: "auth",
      operation: "auth_callback_route",
      reason: "missing_code",
    });
  });

  it("maps a provider-reported callback error without invoking the use case", async () => {
    const response = await GET(
      createCallbackRequest("?error=access_denied&error_code=otp_expired"),
    );

    expect(createAuthContainerMock).not.toHaveBeenCalled();
    expect(completeAuthCallbackExecuteMock).not.toHaveBeenCalled();
    expect(getLocation(response)).toBe(
      "https://spendy.example/auth/login?error=invalid_or_expired_link",
    );
    expect(observabilityErrorMock).toHaveBeenCalledWith("Auth callback failed", {
      feature: "auth",
      operation: "auth_callback_route",
      reason: "provider_error",
      providerErrorCode: "otp_expired",
    });
  });

  it("omits unsafe provider error codes from observability context", async () => {
    const response = await GET(
      createCallbackRequest("?error=access_denied&error_code=%3Cscript%3E"),
    );

    expect(getLocation(response)).toBe(
      "https://spendy.example/auth/login?error=invalid_or_expired_link",
    );
    expect(observabilityErrorMock).toHaveBeenCalledWith("Auth callback failed", {
      feature: "auth",
      operation: "auth_callback_route",
      reason: "provider_error",
    });
  });

  it.each([
    [new AuthenticationFailedError(), "invalid_or_expired_link"],
    [new AuthGatewayError(), "auth_unavailable"],
    [new InvalidAuthUserError(), "invalid_account"],
    [new ProfileProvisioningError(), "profile_setup_failed"],
    [new BaseCurrencyUnavailableError(), "profile_setup_failed"],
  ])("maps typed callback error to %s", async (error, expectedCode) => {
    completeAuthCallbackExecuteMock.mockResolvedValue(err(error));

    const response = await GET(createCallbackRequest("?code=auth-code"));

    expect(getLocation(response)).toBe(
      `https://spendy.example/auth/login?error=${expectedCode}`,
    );
  });

  it("redirects unexpected exceptions with generic code and logs details", async () => {
    completeAuthCallbackExecuteMock.mockRejectedValue(new Error("boom"));

    const response = await GET(createCallbackRequest("?code=super-secret-code"));

    expect(getLocation(response)).toBe(
      "https://spendy.example/auth/login?error=unexpected_error",
    );
    expect(observabilityErrorMock).toHaveBeenCalledWith("Auth callback failed", {
      feature: "auth",
      operation: "auth_callback_route",
      reason: "unexpected_error",
      errorName: "Error",
      errorMessage: "boom",
    });
    expect(JSON.stringify(observabilityErrorMock.mock.calls)).not.toContain(
      "super-secret-code",
    );
  });
});
