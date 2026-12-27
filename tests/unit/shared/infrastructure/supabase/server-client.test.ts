import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { cookieStore, createServerClientMock, cookiesMock } = vi.hoisted(() => {
  const cookieStore = {
    getAll: vi.fn(),
    set: vi.fn(),
  };

  return {
    cookieStore,
    createServerClientMock: vi.fn(() => ({ auth: {} })),
    cookiesMock: vi.fn(async () => cookieStore),
  };
});

vi.mock("@supabase/ssr", () => ({
  createServerClient: createServerClientMock,
}));

vi.mock("next/headers", () => ({
  cookies: cookiesMock,
}));

import { createSupabaseServerClient } from "@/shared/infrastructure/supabase/server-client";

type ServerCookieMethods = {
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

function getServerCookieMethods(): ServerCookieMethods["cookies"] {
  const call = createServerClientMock.mock.calls[0] as unknown[] | undefined;
  const options = call?.[2] as unknown as ServerCookieMethods | undefined;

  if (!options) {
    throw new Error("createServerClient was not called with cookie options");
  }

  return options.cookies;
}

beforeEach(() => {
  cookieStore.getAll.mockReset();
  cookieStore.set.mockReset();
  createServerClientMock.mockClear();
  cookiesMock.mockClear();
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://project.supabase.co");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "publishable-key");
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("createSupabaseServerClient", () => {
  it("creates a server client with the public configuration", async () => {
    await createSupabaseServerClient();

    expect(createServerClientMock).toHaveBeenCalledWith(
      "https://project.supabase.co",
      "publishable-key",
      expect.any(Object),
    );
  });

  it("reads cookies from the request cookie store", async () => {
    const requestCookies = [{ name: "sb-access-token", value: "token" }];
    cookieStore.getAll.mockReturnValue(requestCookies);
    await createSupabaseServerClient();

    const cookieMethods = getServerCookieMethods();

    expect(cookieMethods.getAll()).toEqual(requestCookies);
  });

  it("writes refreshed cookies when the cookie store is mutable", async () => {
    await createSupabaseServerClient();

    const cookieMethods = getServerCookieMethods();
    const refreshedCookies = [
      {
        name: "sb-access-token",
        value: "new-token",
        options: { path: "/", httpOnly: true },
      },
    ];

    cookieMethods.setAll(refreshedCookies, {});

    expect(cookieStore.set).toHaveBeenCalledWith(
      "sb-access-token",
      "new-token",
      { path: "/", httpOnly: true },
    );
  });

  it("tolerates a read-only cookie store", async () => {
    cookieStore.set.mockImplementation(() => {
      throw new Error("Cookies can only be modified in a Server Action");
    });
    await createSupabaseServerClient();

    const cookieMethods = getServerCookieMethods();

    expect(() =>
      cookieMethods.setAll(
        [{ name: "sb-access-token", value: "new-token", options: {} }],
        {},
      ),
    ).not.toThrow();
  });

  it("fails before reading cookies when configuration is missing", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");

    await expect(createSupabaseServerClient()).rejects.toThrow(
      /NEXT_PUBLIC_SUPABASE_URL/,
    );
    expect(cookiesMock).not.toHaveBeenCalled();
  });
});
