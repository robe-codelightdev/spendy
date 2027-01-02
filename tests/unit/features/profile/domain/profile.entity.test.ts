import { describe, expect, it } from "vitest";

import { ImmutableProfileFieldError } from "@/features/profile/domain/immutable-profile-field.error";
import { InvalidProfileError } from "@/features/profile/domain/invalid-profile.error";
import { InvalidProfileLocaleError } from "@/features/profile/domain/invalid-profile-locale.error";
import { InvalidProfileThemeError } from "@/features/profile/domain/invalid-profile-theme.error";
import { InvalidProfileTimezoneError } from "@/features/profile/domain/invalid-profile-timezone.error";
import {
  Profile,
  type ProfileCreateInput,
  type ProfileLocale,
  type ProfileTheme,
  type ProfileUpdateChanges,
} from "@/features/profile/domain/profile.entity";
import { isErr, isOk } from "@/shared/domain/result";

const PROFILE_ID = "550e8400-e29b-41d4-a716-446655440000";
const CURRENCY_ID = "6f1b3c2a-1234-4abc-9def-0123456789ab";

const VALID_INPUT: ProfileCreateInput = {
  id: PROFILE_ID,
  email: "person@example.com",
  fullName: "Jane Doe",
  avatarUrl: "https://example.com/avatar.png",
  theme: "light",
  locale: "es",
  timezone: "America/Montevideo",
  baseCurrencyId: CURRENCY_ID,
};

function createValidProfile(): Profile {
  const result = Profile.create(VALID_INPUT);
  if (isErr(result)) {
    throw result.error;
  }
  return result.value;
}

describe("Profile", () => {
  it("creates a valid profile and normalizes text fields", () => {
    const result = Profile.create({
      ...VALID_INPUT,
      email: "  person@example.com  ",
      fullName: "  Jane Doe  ",
      avatarUrl: "  https://example.com/avatar.png  ",
      timezone: "  America/Montevideo  ",
    });

    expect(isOk(result)).toBe(true);
    if (isOk(result)) {
      expect(result.value.id).toBe(PROFILE_ID);
      expect(result.value.email).toBe("person@example.com");
      expect(result.value.fullName).toBe("Jane Doe");
      expect(result.value.avatarUrl).toBe("https://example.com/avatar.png");
      expect(result.value.theme).toBe("light");
      expect(result.value.locale).toBe("es");
      expect(result.value.timezone).toBe("America/Montevideo");
      expect(result.value.baseCurrencyId).toBe(CURRENCY_ID);
    }
  });

  it("accepts nullable optional fields", () => {
    const result = Profile.create({
      ...VALID_INPUT,
      fullName: null,
      avatarUrl: null,
    });

    expect(isOk(result)).toBe(true);
    if (isOk(result)) {
      expect(result.value.fullName).toBeNull();
      expect(result.value.avatarUrl).toBeNull();
    }
  });

  it("normalizes blank full name and avatar URL to null", () => {
    const result = Profile.create({
      ...VALID_INPUT,
      fullName: "   ",
      avatarUrl: "   ",
    });

    expect(isOk(result)).toBe(true);
    if (isOk(result)) {
      expect(result.value.fullName).toBeNull();
      expect(result.value.avatarUrl).toBeNull();
    }
  });

  it("rejects a full name longer than 120 characters", () => {
    const result = Profile.create({
      ...VALID_INPUT,
      fullName: "a".repeat(121),
    });

    expect(isErr(result)).toBe(true);
    if (isErr(result)) {
      expect(result.error).toBeInstanceOf(InvalidProfileError);
    }
  });

  it.each([
    ["id", { id: "not-a-uuid" }],
    ["baseCurrencyId", { baseCurrencyId: "not-a-uuid" }],
    ["invalid email", { email: "not-an-email" }],
    ["overlong email", { email: `${"a".repeat(250)}@example.com` }],
    ["invalid avatar URL", { avatarUrl: "not-a-url" }],
    ["non-http avatar URL", { avatarUrl: "ftp://example.com/avatar.png" }],
    ["overlong avatar URL", { avatarUrl: `https://example.com/${"a".repeat(2048)}` }],
  ])("rejects %s", (_label, overrides) => {
    const result = Profile.create({
      ...VALID_INPUT,
      ...overrides,
    } as ProfileCreateInput);

    expect(isErr(result)).toBe(true);
    if (isErr(result)) {
      expect(result.error).toBeInstanceOf(InvalidProfileError);
    }
  });

  it.each(["light", "dark"])("accepts theme %s", (theme) => {
    const result = Profile.create({ ...VALID_INPUT, theme });

    expect(isOk(result)).toBe(true);
  });

  it("rejects unsupported theme values", () => {
    const result = Profile.create({
      ...VALID_INPUT,
      theme: "system",
    });

    expect(isErr(result)).toBe(true);
    if (isErr(result)) {
      expect(result.error).toBeInstanceOf(InvalidProfileThemeError);
      expect(result.error.code).toBe("INVALID_PROFILE_THEME");
    }
  });

  it.each(["es", "en"])("accepts locale %s", (locale) => {
    const result = Profile.create({ ...VALID_INPUT, locale });

    expect(isOk(result)).toBe(true);
  });

  it("rejects unsupported locale values", () => {
    const result = Profile.create({
      ...VALID_INPUT,
      locale: "pt",
    });

    expect(isErr(result)).toBe(true);
    if (isErr(result)) {
      expect(result.error).toBeInstanceOf(InvalidProfileLocaleError);
      expect(result.error.code).toBe("INVALID_PROFILE_LOCALE");
    }
  });

  it("validates timezone through the Timezone value object", () => {
    const accepted = Profile.create({
      ...VALID_INPUT,
      timezone: "Europe/London",
    });
    const rejected = Profile.create({ ...VALID_INPUT, timezone: "UTC" });

    expect(isOk(accepted)).toBe(true);
    expect(isErr(rejected)).toBe(true);
    if (isErr(rejected)) {
      expect(rejected.error).toBeInstanceOf(InvalidProfileTimezoneError);
    }
  });

  it("updates editable fields without changing the original profile", () => {
    const profile = createValidProfile();
    const result = profile.update({
      fullName: "  Jane Smith  ",
      theme: "dark",
      locale: "en",
      timezone: "Europe/London",
    });

    expect(isOk(result)).toBe(true);
    if (isOk(result)) {
      expect(result.value).not.toBe(profile);
      expect(result.value.fullName).toBe("Jane Smith");
      expect(result.value.theme).toBe("dark");
      expect(result.value.locale).toBe("en");
      expect(result.value.timezone).toBe("Europe/London");
      expect(result.value.id).toBe(profile.id);
      expect(result.value.email).toBe(profile.email);
      expect(result.value.avatarUrl).toBe(profile.avatarUrl);
      expect(result.value.baseCurrencyId).toBe(profile.baseCurrencyId);
    }
    expect(profile.fullName).toBe("Jane Doe");
    expect(profile.theme).toBe("light");
    expect(profile.locale).toBe("es");
    expect(profile.timezone).toBe("America/Montevideo");
  });

  it("clears full name when updating it to null", () => {
    const profile = createValidProfile();
    const result = profile.update({ fullName: null });

    expect(isOk(result)).toBe(true);
    if (isOk(result)) {
      expect(result.value.fullName).toBeNull();
    }
  });

  it.each(["id", "email", "baseCurrencyId", "avatarUrl"] as const)(
    "rejects updates that attempt to change %s",
    (field) => {
      const profile = createValidProfile();
      const changes = {
        [field]: field === "avatarUrl" ? "https://example.com/new.png" : "changed",
      } as unknown as ProfileUpdateChanges;

      const result = profile.update(changes);

      expect(isErr(result)).toBe(true);
      if (isErr(result)) {
        expect(result.error).toBeInstanceOf(ImmutableProfileFieldError);
        expect(result.error.code).toBe("IMMUTABLE_PROFILE_FIELD");
        if (result.error instanceof ImmutableProfileFieldError) {
          expect(result.error.field).toBe(field);
        }
      }
      expect(profile.avatarUrl).toBe(VALID_INPUT.avatarUrl);
      expect(profile.baseCurrencyId).toBe(CURRENCY_ID);
      expect(profile.email).toBe(VALID_INPUT.email);
      expect(profile.id).toBe(PROFILE_ID);
    },
  );

  it("rejects invalid editable field values during update", () => {
    const profile = createValidProfile();

    const invalidFullName = profile.update({ fullName: "a".repeat(121) });
    const invalidTheme = profile.update({
      theme: "system" as ProfileTheme,
    });
    const invalidLocale = profile.update({
      locale: "pt" as ProfileLocale,
    });
    const invalidTimezone = profile.update({ timezone: "UTC" });

    expect(isErr(invalidFullName)).toBe(true);
    expect(isErr(invalidTheme)).toBe(true);
    expect(isErr(invalidLocale)).toBe(true);
    expect(isErr(invalidTimezone)).toBe(true);
  });
});
