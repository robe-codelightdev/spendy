import { describe, expect, it } from "vitest";

import { InvalidProfileTimezoneError } from "@/features/profile/domain/invalid-profile-timezone.error";
import { Timezone } from "@/features/profile/domain/timezone.vo";
import { isErr, isOk } from "@/shared/domain/result";

describe("Timezone", () => {
  it.each(["America/Montevideo", "Europe/London", "Asia/Tokyo"])(
    "accepts geographic IANA timezone %s",
    (timezone) => {
      const result = Timezone.create(timezone);

      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.value).toBe(timezone);
        expect(result.value.toString()).toBe(timezone);
      }
    },
  );

  it("trims surrounding whitespace", () => {
    const result = Timezone.create("  America/Montevideo  ");

    expect(isOk(result)).toBe(true);
    if (isOk(result)) {
      expect(result.value.value).toBe("America/Montevideo");
    }
  });

  it.each([
    "UTC",
    "Etc/UTC",
    "Etc/GMT+3",
    "GMT",
    "GMT+3",
    "UTC+3",
    "+03:00",
    "-03:00",
    "+03",
  ])("rejects universal, Etc, or fixed-offset timezone %s", (timezone) => {
    const result = Timezone.create(timezone);

    expect(isErr(result)).toBe(true);
    if (isErr(result)) {
      expect(result.error).toBeInstanceOf(InvalidProfileTimezoneError);
      expect(result.error.code).toBe("INVALID_PROFILE_TIMEZONE");
    }
  });

  it.each(["", "   ", "Invalid/Zone", "A".repeat(65)])(
    "rejects invalid, empty, or overlong timezone %j",
    (timezone) => {
      const result = Timezone.create(timezone);

      expect(isErr(result)).toBe(true);
      if (isErr(result)) {
        expect(result.error).toBeInstanceOf(InvalidProfileTimezoneError);
      }
    },
  );
});
