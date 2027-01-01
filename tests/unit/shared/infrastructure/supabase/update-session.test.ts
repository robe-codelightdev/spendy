import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const { createServerClientMock, getClaimsMock } = vi.hoisted(() => ({
  createServerClientMock: vi.fn(),
  getClaimsMock: vi.fn(),
}));

vi.mock("@supabase/ssr", () => ({
  createServerClient: createServerClientMock,
}));

import { updateSupabaseSession } from "@/shared/infrastructure/supabase/update-session";

type ServerCookieOptions = {
  cookies: {
    getAll: () => Array<{ name: string; value: string }>;
    setAll: (
      cookies: Array<{
        name: string;
        value: string;
        options: Record<string, unknown>;
      }>,
      headers: Record<string, string>,
    ) => void;
  };
};

function getCookieOptions(): ServerCookieOptions["cookies"] {
  const call = createServerClientMock.mock.calls[0] as unknown[] | undefined;
  const options = call?.[2] as unknown as ServerCookieOptions | undefined;

  if (!options) {
    throw new Error("createServerClient was not called with cookie options");
  }

  return options.cookies;
}

beforeEach(() => {
  createServerClientMock.mockReset();
  getClaimsMock.mockReset();
  getClaimsMock.mockResolvedValue({ data: { claims: null }, error: null });
  createServerClientMock.mockReturnValue({
    auth: { getClaims: getClaimsMock },
  });
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://project.supabase.co");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "publishable-key");
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("updateSupabaseSession", () => {
  it("propagates refreshed cookies and cache-control headers", async () => {
    getClaimsMock.mockImplementation(async () => {
      getCookieOptions().setAll(
        [
          {
            name: "sb-access-token",
            value: "new-access-token",
            options: { path: "/", httpOnly: true, sameSite: "lax" },
          },
          {
            name: "sb-refresh-token",
            value: "new-refresh-token",
            options: { path: "/", httpOnly: true, sameSite: "lax" },
          },
        ],
        {
          "Cache-Control":
            "private, no-cache, no-store, must-revalidate, max-age=0",
          Expires: "0",
          Pragma: "no-cache",
        },
      );

      return { data: { claims: { sub: "user-1" } }, error: null };
    });

    const request = new NextRequest("http://localhost/dashboard");
    const response = await updateSupabaseSession(request);

    expect(createServerClientMock).toHaveBeenCalledWith(
      "https://project.supabase.co",
      "publishable-key",
      expect.objectContaining({
        cookies: expect.objectContaining({
          getAll: expect.any(Function),
          setAll: expect.any(Function),
        }),
      }),
    );
    expect(getClaimsMock).toHaveBeenCalledTimes(1);
    expect(response.cookies.get("sb-access-token")?.value).toBe(
      "new-access-token",
    );
    expect(response.cookies.get("sb-refresh-token")?.value).toBe(
      "new-refresh-token",
    );
    expect(response.headers.get("Cache-Control")).toBe(
      "private, no-cache, no-store, must-revalidate, max-age=0",
    );
    expect(response.headers.get("Expires")).toBe("0");
    expect(response.headers.get("Pragma")).toBe("no-cache");
    expect(response.status).toBe(200);
    expect(response.headers.get("location")).toBeNull();
    expect(response.headers.get("x-middleware-request-x-pathname")).toBe(
      "/dashboard",
    );
    expect(response.headers.get("x-request-id")).toEqual(expect.any(String));
    expect(response.headers.get("x-middleware-request-x-request-id")).toBe(
      response.headers.get("x-request-id"),
    );
  });

  it("passes through without redirecting when no session is refreshed", async () => {
    const request = new NextRequest("http://localhost/auth/login", {
      headers: { cookie: "sb-access-token=existing-token" },
    });

    const response = await updateSupabaseSession(request);

    expect(getClaimsMock).toHaveBeenCalledTimes(1);
    expect(response.status).toBe(200);
    expect(response.headers.get("location")).toBeNull();

    const cookieOptions = getCookieOptions();
    expect(cookieOptions.getAll()).toEqual([
      { name: "sb-access-token", value: "existing-token" },
    ]);
    expect(response.headers.get("x-middleware-request-x-pathname")).toBe(
      "/auth/login",
    );
    expect(response.headers.get("x-request-id")).toEqual(expect.any(String));
  });

  it("overwrites a client-supplied pathname header and forwards pathname plus query", async () => {
    const request = new NextRequest("http://localhost/dashboard?tab=x", {
      headers: { "x-pathname": "/spoofed" },
    });

    const response = await updateSupabaseSession(request);

    expect(response.headers.get("x-middleware-request-x-pathname")).toBe(
      "/dashboard?tab=x",
    );
  });

  it("forwards an explicit pathname option", async () => {
    const request = new NextRequest("http://localhost/dashboard");

    const response = await updateSupabaseSession(request, {
      pathname: "/settings/catalogs?tab=y",
    });

    expect(response.headers.get("x-middleware-request-x-pathname")).toBe(
      "/settings/catalogs?tab=y",
    );
  });

  it("forwards an explicit request id to request and response headers", async () => {
    const request = new NextRequest("http://localhost/dashboard");

    const response = await updateSupabaseSession(request, {
      requestId: "request-123",
    });

    expect(response.headers.get("x-request-id")).toBe("request-123");
    expect(response.headers.get("x-middleware-request-x-request-id")).toBe(
      "request-123",
    );
  });
});
