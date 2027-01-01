import { describe, expect, it, vi } from "vitest";
import { ConsoleObservability } from "@/shared/infrastructure/observability/console-observability";
import { runWithRequestContext } from "@/shared/infrastructure/observability/request-context";

function createTarget(): Pick<Console, "info" | "warn" | "error"> {
  return {
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
  };
}

describe("ConsoleObservability", () => {
  it("forwards info entries with context to console.info", () => {
    const target = createTarget();
    const observability = new ConsoleObservability(target);
    const context = { feature: "budgets" };

    observability.info("Budget loaded", context);

    expect(target.info).toHaveBeenCalledTimes(1);
    expect(target.info).toHaveBeenCalledWith("Budget loaded", context);
    expect(vi.mocked(target.info).mock.calls[0]?.[1]).toBe(context);
    expect(target.warn).not.toHaveBeenCalled();
    expect(target.error).not.toHaveBeenCalled();
  });

  it("forwards warning entries with context to console.warn", () => {
    const target = createTarget();
    const observability = new ConsoleObservability(target);
    const context = { threshold: 80 };

    observability.warn("Budget nearing its limit", context);

    expect(target.warn).toHaveBeenCalledTimes(1);
    expect(target.warn).toHaveBeenCalledWith("Budget nearing its limit", context);
    expect(vi.mocked(target.warn).mock.calls[0]?.[1]).toBe(context);
    expect(target.info).not.toHaveBeenCalled();
    expect(target.error).not.toHaveBeenCalled();
  });

  it("forwards error entries with context to console.error", () => {
    const target = createTarget();
    const observability = new ConsoleObservability(target);
    const cause = new Error("Database unavailable");
    const context = { error: cause };

    observability.error("Expense creation failed", context);

    expect(target.error).toHaveBeenCalledTimes(1);
    expect(target.error).toHaveBeenCalledWith("Expense creation failed", context);
    expect(vi.mocked(target.error).mock.calls[0]?.[1]).toBe(context);
    expect(context.error).toBe(cause);
    expect(target.info).not.toHaveBeenCalled();
    expect(target.warn).not.toHaveBeenCalled();
  });

  it("forwards entries without context using only the message", () => {
    const target = createTarget();
    const observability = new ConsoleObservability(target);

    observability.info("User signed in");
    observability.warn("Session refreshed");
    observability.error("Unhandled failure");

    expect(target.info).toHaveBeenCalledWith("User signed in");
    expect(target.warn).toHaveBeenCalledWith("Session refreshed");
    expect(target.error).toHaveBeenCalledWith("Unhandled failure");
  });

  it("adds the request id from the async context to log entries", async () => {
    const target = createTarget();
    const observability = new ConsoleObservability(target);

    await runWithRequestContext("request-123", async () => {
      observability.error("Password login failed", { feature: "auth" });
    });

    expect(target.error).toHaveBeenCalledWith("Password login failed", {
      requestId: "request-123",
      feature: "auth",
    });
  });

  it("logs only the request id when there is context but no entry metadata", () => {
    const target = createTarget();
    const observability = new ConsoleObservability(target);

    runWithRequestContext("request-456", () => {
      observability.warn("Slow request");
    });

    expect(target.warn).toHaveBeenCalledWith("Slow request", {
      requestId: "request-456",
    });
    expect(vi.mocked(target.warn).mock.calls[0]?.[1]).toEqual({
      requestId: "request-456",
    });
  });
});
