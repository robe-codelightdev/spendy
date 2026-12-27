import { describe, expect, it } from "vitest";
import { err, isErr, isOk, ok } from "@/shared/domain/result";

describe("Result helpers", () => {
  it("creates a successful result carrying its value", () => {
    const result = ok(42);

    expect(result.ok).toBe(true);
    expect(isOk(result)).toBe(true);
    expect(isErr(result)).toBe(false);

    if (isOk(result)) {
      expect(result.value).toBe(42);
    }
  });

  it("creates a failure result carrying its error", () => {
    const result = err("boom");

    expect(result.ok).toBe(false);
    expect(isOk(result)).toBe(false);
    expect(isErr(result)).toBe(true);

    if (isErr(result)) {
      expect(result.error).toBe("boom");
    }
  });
});
