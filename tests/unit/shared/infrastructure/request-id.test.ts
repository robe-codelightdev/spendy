import { describe, expect, it } from "vitest";

import { resolveRequestId } from "@/shared/infrastructure/request-id";

describe("resolveRequestId", () => {
  it("reuses a valid incoming request id", () => {
    expect(resolveRequestId("request-123")).toBe("request-123");
  });

  it("trims a valid incoming request id", () => {
    expect(resolveRequestId("  request-123  ")).toBe("request-123");
  });

  it("generates a request id when the header is missing", () => {
    const requestId = resolveRequestId(null);

    expect(requestId).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/,
    );
  });

  it.each(["<<<>>>", "a".repeat(129)])(
    "generates a request id when the incoming value is invalid: %s",
    (value) => {
      const requestId = resolveRequestId(value);

      expect(requestId).not.toBe(value);
      expect(requestId).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/,
      );
    },
  );
});
