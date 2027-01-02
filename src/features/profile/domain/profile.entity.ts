import { err, isErr, ok, type Result } from "@/shared/domain/result";

import { ImmutableProfileFieldError } from "./immutable-profile-field.error";
import { InvalidProfileError } from "./invalid-profile.error";
import { InvalidProfileLocaleError } from "./invalid-profile-locale.error";
import { InvalidProfileThemeError } from "./invalid-profile-theme.error";
import { InvalidProfileTimezoneError } from "./invalid-profile-timezone.error";
import { Timezone } from "./timezone.vo";

export const PROFILE_THEMES = ["light", "dark"] as const;
export type ProfileTheme = (typeof PROFILE_THEMES)[number];

export const PROFILE_LOCALES = ["es", "en"] as const;
export type ProfileLocale = (typeof PROFILE_LOCALES)[number];

export type ProfileCreateInput = {
  id: string;
  email: string;
  fullName: string | null;
  avatarUrl: string | null;
  theme: string;
  locale: string;
  timezone: string;
  baseCurrencyId: string;
};

export type ProfileUpdateChanges = {
  fullName?: string | null;
  theme?: ProfileTheme;
  locale?: ProfileLocale;
  timezone?: string;
};

export type ProfileImmutableField =
  | "id"
  | "email"
  | "baseCurrencyId"
  | "avatarUrl";

export type ProfileValidationError =
  | InvalidProfileError
  | InvalidProfileThemeError
  | InvalidProfileLocaleError
  | InvalidProfileTimezoneError;

export type ProfileUpdateError =
  | ProfileValidationError
  | ImmutableProfileFieldError;

const IMMUTABLE_PROFILE_FIELDS: readonly ProfileImmutableField[] = [
  "id",
  "email",
  "baseCurrencyId",
  "avatarUrl",
];

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_EMAIL_LENGTH = 254;
const MAX_FULL_NAME_LENGTH = 120;
const MAX_AVATAR_URL_LENGTH = 2048;

function validateUuid(
  value: string,
  message: string,
): Result<string, InvalidProfileError> {
  if (typeof value !== "string" || !UUID_PATTERN.test(value)) {
    return err(new InvalidProfileError(message));
  }
  return ok(value);
}

function normalizeEmail(value: string): Result<string, InvalidProfileError> {
  if (typeof value !== "string") {
    return err(new InvalidProfileError("Email must be a valid email address"));
  }

  const trimmed = value.trim();
  if (
    trimmed.length === 0 ||
    trimmed.length > MAX_EMAIL_LENGTH ||
    !EMAIL_PATTERN.test(trimmed)
  ) {
    return err(new InvalidProfileError("Email must be a valid email address"));
  }

  return ok(trimmed);
}

function normalizeFullName(
  value: string | null,
): Result<string | null, InvalidProfileError> {
  if (value === null) {
    return ok(null);
  }

  if (typeof value !== "string") {
    return err(new InvalidProfileError("Full name must be text or null"));
  }

  const trimmed = value.trim();
  if (trimmed.length === 0) {
    return ok(null);
  }

  if (trimmed.length > MAX_FULL_NAME_LENGTH) {
    return err(
      new InvalidProfileError("Full name must be at most 120 characters"),
    );
  }

  return ok(trimmed);
}

function normalizeAvatarUrl(
  value: string | null,
): Result<string | null, InvalidProfileError> {
  if (value === null) {
    return ok(null);
  }

  if (typeof value !== "string") {
    return err(new InvalidProfileError("Avatar URL must be text or null"));
  }

  const trimmed = value.trim();
  if (trimmed.length === 0) {
    return ok(null);
  }

  if (trimmed.length > MAX_AVATAR_URL_LENGTH) {
    return err(
      new InvalidProfileError("Avatar URL must be at most 2048 characters"),
    );
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return err(new InvalidProfileError("Avatar URL must be a valid http(s) URL"));
    }
  } catch {
    return err(new InvalidProfileError("Avatar URL must be a valid http(s) URL"));
  }

  return ok(trimmed);
}

function parseTheme(value: string): Result<ProfileTheme, InvalidProfileThemeError> {
  if (value === "light" || value === "dark") {
    return ok(value);
  }
  return err(new InvalidProfileThemeError());
}

function parseLocale(
  value: string,
): Result<ProfileLocale, InvalidProfileLocaleError> {
  if (value === "es" || value === "en") {
    return ok(value);
  }
  return err(new InvalidProfileLocaleError());
}

function findImmutableField(changes: object): ProfileImmutableField | null {
  for (const field of IMMUTABLE_PROFILE_FIELDS) {
    if (Object.prototype.hasOwnProperty.call(changes, field)) {
      return field;
    }
  }
  return null;
}

export class Profile {
  private constructor(
    readonly id: string,
    readonly email: string,
    readonly fullName: string | null,
    readonly avatarUrl: string | null,
    readonly theme: ProfileTheme,
    readonly locale: ProfileLocale,
    readonly timezone: string,
    readonly baseCurrencyId: string,
  ) {}

  static create(
    input: ProfileCreateInput,
  ): Result<Profile, ProfileValidationError> {
    const idResult = validateUuid(
      input.id,
      "Profile id must be a valid UUID",
    );
    if (isErr(idResult)) {
      return err(idResult.error);
    }

    const baseCurrencyResult = validateUuid(
      input.baseCurrencyId,
      "Base currency id must be a valid UUID",
    );
    if (isErr(baseCurrencyResult)) {
      return err(baseCurrencyResult.error);
    }

    const emailResult = normalizeEmail(input.email);
    if (isErr(emailResult)) {
      return err(emailResult.error);
    }

    const fullNameResult = normalizeFullName(input.fullName);
    if (isErr(fullNameResult)) {
      return err(fullNameResult.error);
    }

    const avatarUrlResult = normalizeAvatarUrl(input.avatarUrl);
    if (isErr(avatarUrlResult)) {
      return err(avatarUrlResult.error);
    }

    const themeResult = parseTheme(input.theme);
    if (isErr(themeResult)) {
      return err(themeResult.error);
    }

    const localeResult = parseLocale(input.locale);
    if (isErr(localeResult)) {
      return err(localeResult.error);
    }

    const timezoneResult = Timezone.create(input.timezone);
    if (isErr(timezoneResult)) {
      return err(timezoneResult.error);
    }

    return ok(
      new Profile(
        idResult.value,
        emailResult.value,
        fullNameResult.value,
        avatarUrlResult.value,
        themeResult.value,
        localeResult.value,
        timezoneResult.value.value,
        baseCurrencyResult.value,
      ),
    );
  }

  update(
    changes: ProfileUpdateChanges,
  ): Result<Profile, ProfileUpdateError> {
    const immutableField = findImmutableField(changes);
    if (immutableField) {
      return err(new ImmutableProfileFieldError(immutableField));
    }

    let fullName = this.fullName;
    if (changes.fullName !== undefined) {
      const fullNameResult = normalizeFullName(changes.fullName);
      if (isErr(fullNameResult)) {
        return err(fullNameResult.error);
      }
      fullName = fullNameResult.value;
    }

    let theme = this.theme;
    if (changes.theme !== undefined) {
      const themeResult = parseTheme(changes.theme);
      if (isErr(themeResult)) {
        return err(themeResult.error);
      }
      theme = themeResult.value;
    }

    let locale = this.locale;
    if (changes.locale !== undefined) {
      const localeResult = parseLocale(changes.locale);
      if (isErr(localeResult)) {
        return err(localeResult.error);
      }
      locale = localeResult.value;
    }

    let timezone = this.timezone;
    if (changes.timezone !== undefined) {
      const timezoneResult = Timezone.create(changes.timezone);
      if (isErr(timezoneResult)) {
        return err(timezoneResult.error);
      }
      timezone = timezoneResult.value.value;
    }

    return ok(
      new Profile(
        this.id,
        this.email,
        fullName,
        this.avatarUrl,
        theme,
        locale,
        timezone,
        this.baseCurrencyId,
      ),
    );
  }
}
