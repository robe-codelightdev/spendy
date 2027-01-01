import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { updateSupabaseSessionMock } = vi.hoisted(() => ({
  updateSupabaseSessionMock: vi.fn(),
}));

vi.mock("@/shared/infrastructure/supabase/update-session", () => ({
  updateSupabaseSession: updateSupabaseSessionMock,
}));

import { proxy } from "@/proxy";

beforeEach(() => {
  updateSupabaseSessionMock.mockReset();
  updateSupabaseSessionMock.mockResolvedValue(new Response(null));
});

describe("proxy", () => {
  it("forwards pathname and query metadata for session refresh", async () => {
    const request = new NextRequest("http://localhost/dashboard?tab=x");

    await proxy(request);

    expect(updateSupabaseSessionMock).toHaveBeenCalledWith(request, {
      pathname: "/dashboard?tab=x",
      requestId: expect.any(String),
    });
  });

  it("ignores client-supplied pathname headers", async () => {
    const request = new NextRequest("http://localhost/auth/login", {
      headers: { "x-pathname": "/spoofed" },
    });

    await proxy(request);

    expect(updateSupabaseSessionMock).toHaveBeenCalledWith(request, {
      pathname: "/auth/login",
      requestId: expect.any(String),
    });
  });

  it("reuses a valid incoming request id", async () => {
    const request = new NextRequest("http://localhost/dashboard", {
      headers: { "x-request-id": "request-123" },
    });

    await proxy(request);

    expect(updateSupabaseSessionMock).toHaveBeenCalledWith(request, {
      pathname: "/dashboard",
      requestId: "request-123",
    });
  });
});
