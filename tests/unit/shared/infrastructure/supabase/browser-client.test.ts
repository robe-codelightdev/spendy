import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { createBrowserClientMock } = vi.hoisted(() => ({
  createBrowserClientMock: vi.fn(() => ({ auth: {} })),
}));

vi.mock("@supabase/ssr", () => ({
  createBrowserClient: createBrowserClientMock,
}));

import { createSupabaseBrowserClient } from "@/shared/infrastructure/supabase/browser-client";

beforeEach(() => {
  createBrowserClientMock.mockClear();
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://project.supabase.co");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "publishable-key");
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("createSupabaseBrowserClient", () => {
  it("creates a browser client with the public configuration", () => {
    const client = createSupabaseBrowserClient();

    expect(createBrowserClientMock).toHaveBeenCalledWith(
      "https://project.supabase.co",
      "publishable-key",
    );
    expect(client).toEqual({ auth: {} });
  });

  it("fails without creating a client when configuration is missing", () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "");

    expect(() => createSupabaseBrowserClient()).toThrow(
      /NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY/,
    );
    expect(createBrowserClientMock).not.toHaveBeenCalled();
  });
});
