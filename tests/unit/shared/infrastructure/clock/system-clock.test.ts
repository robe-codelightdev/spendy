import { afterEach, describe, expect, it, vi } from "vitest";
import { SystemClock } from "@/shared/infrastructure/clock/system-clock";

describe("SystemClock", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("returns the current system instant", () => {
    vi.useFakeTimers();
    const instant = new Date("2026-12-31T23:30:00.000Z");
    vi.setSystemTime(instant);
    const clock = new SystemClock();

    const now = clock.now();

    expect(now).toEqual(instant);
  });

  it("returns a new date instance on each call", () => {
    const clock = new SystemClock();

    const first = clock.now();
    const second = clock.now();

    expect(first).not.toBe(second);
  });
});
