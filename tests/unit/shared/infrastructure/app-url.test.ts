import { afterEach, describe, expect, it, vi } from "vitest";

import { getAppOrigin } from "@/shared/infrastructure/app-url";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("getAppOrigin", () => {
  it("returns the normalized origin for an https app URL", () => {
    vi.stubEnv("APP_URL", "https://spendy.example");

    expect(getAppOrigin()).toBe("https://spendy.example");
  });

  it("normalizes a trailing slash and host casing", () => {
    vi.stubEnv("APP_URL", "https://Spendy.Example/");

    expect(getAppOrigin()).toBe("https://spendy.example");
  });

  it("accepts an http origin for local development", () => {
    vi.stubEnv("APP_URL", "http://localhost:3000");

    expect(getAppOrigin()).toBe("http://localhost:3000");
  });

  it.each(["", "   "])(
    "throws naming APP_URL when the value is blank: %j",
    (value) => {
      vi.stubEnv("APP_URL", value);

      expect(() => getAppOrigin()).toThrow(/APP_URL/);
    },
  );

  it("throws naming APP_URL when the value is missing", () => {
    vi.stubEnv("APP_URL", undefined as unknown as string);

    expect(() => getAppOrigin()).toThrow(/APP_URL/);
  });

  it.each([
    "not-a-url",
    "ftp://spendy.example",
    "https://user:secret@spendy.example",
    "https://user@spendy.example",
    "https://spendy.example/path",
    "https://spendy.example/?query=1",
    "https://spendy.example/#hash",
  ])("rejects an invalid app URL: %s", (appUrl) => {
    vi.stubEnv("APP_URL", appUrl);

    expect(() => getAppOrigin()).toThrow(/APP_URL/);
  });
});
