import { describe, expect, it } from "vitest";

import { encodeRouteSegment, routes } from "@/shared/presentation/routes";

describe("routes", () => {
  it("returns canonical paths for static routes", () => {
    expect(routes.home()).toBe("/");
    expect(routes.auth.recover()).toBe("/auth/recover");
    expect(routes.auth.resetPassword()).toBe("/auth/reset-password");
    expect(routes.auth.callback()).toBe("/auth/callback");
    expect(routes.dashboard()).toBe("/dashboard");
  });

  it("returns the canonical login path without parameters", () => {
    expect(routes.auth.login()).toBe("/auth/login");
    expect(routes.auth.login({})).toBe("/auth/login");
  });

  it("encodes login query parameters", () => {
    expect(
      routes.auth.login({
        error: "invalid_or_expired_link",
        next: "/dashboard?tab=x",
      }),
    ).toBe(
      "/auth/login?error=invalid_or_expired_link&next=%2Fdashboard%3Ftab%3Dx",
    );
  });

  it("encodes callback query parameters", () => {
    expect(
      routes.auth.callback({ code: "a b/c", next: "/dashboard?tab=x" }),
    ).toBe("/auth/callback?code=a+b%2Fc&next=%2Fdashboard%3Ftab%3Dx");
  });

  it("omits absent, null, and empty query parameters", () => {
    expect(routes.auth.login({ error: undefined, next: null })).toBe(
      "/auth/login",
    );
    expect(routes.auth.login({ error: "", next: "" })).toBe("/auth/login");
    expect(routes.auth.callback({ code: "", next: undefined })).toBe(
      "/auth/callback",
    );
  });

  it("returns only relative internal paths", () => {
    const paths = [
      routes.home(),
      routes.auth.login({ next: "https://evil.example" }),
      routes.auth.recover(),
      routes.auth.resetPassword(),
      routes.auth.callback({ code: "code" }),
      routes.dashboard(),
    ];

    for (const path of paths) {
      expect(path.startsWith("/")).toBe(true);
      expect(path).not.toContain("://");
    }
  });
});

describe("encodeRouteSegment", () => {
  it("percent-encodes reserved and non-ASCII characters as one segment", () => {
    expect(encodeRouteSegment("a/b?c dñ")).toBe("a%2Fb%3Fc%20d%C3%B1");
  });
});
