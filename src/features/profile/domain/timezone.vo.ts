import { err, ok, type Result } from "@/shared/domain/result";

import { InvalidProfileTimezoneError } from "./invalid-profile-timezone.error";

const MAX_TIMEZONE_LENGTH = 64;
const SUPPORTED_TIMEZONES: ReadonlySet<string> = new Set(
  Intl.supportedValuesOf("timeZone"),
);
const FIXED_OFFSET_PATTERN = /^[+-]\d{2}(?::?\d{2})?$/;

function isDisallowedTimezone(value: string): boolean {
  return (
    value === "UTC" ||
    value === "GMT" ||
    value.startsWith("Etc/") ||
    value.startsWith("GMT+") ||
    value.startsWith("GMT-") ||
    value.startsWith("UTC+") ||
    value.startsWith("UTC-") ||
    FIXED_OFFSET_PATTERN.test(value)
  );
}

export class Timezone {
  private constructor(readonly value: string) {}

  static create(value: string): Result<Timezone, InvalidProfileTimezoneError> {
    if (typeof value !== "string") {
      return err(new InvalidProfileTimezoneError());
    }

    const trimmed = value.trim();
    if (trimmed.length === 0 || trimmed.length > MAX_TIMEZONE_LENGTH) {
      return err(new InvalidProfileTimezoneError());
    }

    if (isDisallowedTimezone(trimmed) || !SUPPORTED_TIMEZONES.has(trimmed)) {
      return err(new InvalidProfileTimezoneError());
    }

    return ok(new Timezone(trimmed));
  }

  toString(): string {
    return this.value;
  }
}
