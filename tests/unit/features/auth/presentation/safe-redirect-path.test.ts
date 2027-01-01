import { describe, expect, it } from "vitest";

import {
  resolveSafeInternalPath,
  resolveSafeRedirectPath,
} from "@/features/auth/presentation/safe-redirect-path";

describe("resolveSafeRedirectPath", () => {
  it.each([
    ["/reset-password", "/reset-password"],
    ["/reset-password?source=email#section", "/reset-password?source=email#section"],
    ["/", "/"],
    ["/settings/catalogs", "/settings/catalogs"],
    [
      "/settings/catalogs?returnTo=https://spendy.invalid/a",
      "/settings/catalogs?returnTo=https://spendy.invalid/a",
    ],
  ])("keeps safe internal path %s", (value, expected) => {
    expect(resolveSafeRedirectPath(value)).toBe(expected);
  });

  it.each([
    null,
    "",
    "   ",
    "reset-password",
    "https://evil.example/reset-password",
    "http://evil.example",
    "//evil.example",
    "/\\evil.example",
    "/%5cevil.example",
    "/%5Cevil.example",
    "javascript:alert(1)",
    "/reset\npassword",
    "/reset\rpassword",
    "/reset\tpassword",
    "/reset\u007fpassword",
    "/auth/callback",
    "/auth/callback/",
    "/auth//callback",
    "/auth//callback/",
    "/%61uth//callback",
    "/auth/callback?code=abc",
    "/AUTH/callback",
    "/foo/../auth/callback",
    "/%61uth/callback",
    "/%E0%A4%A",
    "/..//evil.example",
    "/.//evil.example",
    "/foo/..//evil.example",
    "/%2e%2e//evil.example",
    "/settings//catalogs",
    "/settings///catalogs",
    "/settings/%2fcatalogs",
  ])("falls back to dashboard for unsafe value %j", (value) => {
    expect(resolveSafeRedirectPath(value)).toBe("/dashboard");
  });

  it("allows a caller-specific fallback path", () => {
    expect(resolveSafeRedirectPath("https://evil.example", "/auth/login")).toBe(
      "/auth/login",
    );
  });
});

describe("resolveSafeInternalPath", () => {
  it("returns a validated internal path", () => {
    expect(resolveSafeInternalPath("/dashboard?tab=x")).toBe("/dashboard?tab=x");
  });

  it.each([null, "", "   ", "https://evil.example", "//evil.example", "/auth/callback"])(
    "returns null for missing or unsafe value %j",
    (value) => {
      expect(resolveSafeInternalPath(value)).toBeNull();
    },
  );
});
