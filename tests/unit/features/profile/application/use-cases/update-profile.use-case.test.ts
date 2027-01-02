import { describe, expect, it } from "vitest";

import type { UpdateProfileInput } from "@/features/profile/application/dtos/update-profile.dto";
import { UpdateProfileUseCase } from "@/features/profile/application/use-cases/update-profile.use-case";
import { ImmutableProfileFieldError } from "@/features/profile/domain/immutable-profile-field.error";
import { InvalidProfileError } from "@/features/profile/domain/invalid-profile.error";
import { InvalidProfileLocaleError } from "@/features/profile/domain/invalid-profile-locale.error";
import { InvalidProfileThemeError } from "@/features/profile/domain/invalid-profile-theme.error";
import { InvalidProfileTimezoneError } from "@/features/profile/domain/invalid-profile-timezone.error";
import {
  Profile,
  type ProfileLocale,
  type ProfileTheme,
} from "@/features/profile/domain/profile.entity";
import { ProfileNotFoundError } from "@/features/profile/domain/profile-not-found.error";
import { ProfilePersistenceError } from "@/features/profile/domain/profile-persistence.error";
import { err, isErr, isOk, ok } from "@/shared/domain/result";

import { FakeObservability } from "../fakes/fake-observability";
import { FakeProfileRepository } from "../fakes/fake-profile-repository";

const USER_ID = "550e8400-e29b-41d4-a716-446655440000";
const CURRENCY_ID = "6f1b3c2a-1234-4abc-9def-0123456789ab";
const EMAIL = "distinctive.email@example.com";
const FULL_NAME = "Distinctive Full Name";
const AVATAR_URL = "https://example.com/distinctive-avatar.png";
const TIMEZONE = "Europe/London";

function createProfile(): Profile {
  const result = Profile.create({
    id: USER_ID,
    email: EMAIL,
    fullName: FULL_NAME,
    avatarUrl: AVATAR_URL,
    theme: "dark",
    locale: "en",
    timezone: TIMEZONE,
    baseCurrencyId: CURRENCY_ID,
  });
  if (isErr(result)) {
    throw result.error;
  }
  return result.value;
}

function assertNoProfileFieldValuesLogged(
  context: unknown,
  extraValues: string[] = [],
): void {
  const serialized = JSON.stringify(context);
  expect(serialized).not.toContain(EMAIL);
  expect(serialized).not.toContain(FULL_NAME);
  expect(serialized).not.toContain(AVATAR_URL);
  expect(serialized).not.toContain(TIMEZONE);
  for (const value of extraValues) {
    expect(serialized).not.toContain(value);
  }
}

describe("UpdateProfileUseCase", () => {
  it("updates editable fields and persists audit actor", async () => {
    const repository = new FakeProfileRepository();
    repository.profile = createProfile();
    const observability = new FakeObservability();
    const useCase = new UpdateProfileUseCase(repository, observability);

    const result = await useCase.execute({
      userId: USER_ID,
      fullName: "  Updated Name  ",
      theme: "light",
      locale: "es",
      timezone: "America/Montevideo",
    });

    expect(isOk(result)).toBe(true);
    if (isOk(result)) {
      expect(result.value.fullName).toBe("Updated Name");
      expect(result.value.theme).toBe("light");
      expect(result.value.locale).toBe("es");
      expect(result.value.timezone).toBe("America/Montevideo");
      expect(result.value.id).toBe(USER_ID);
      expect(result.value.email).toBe(EMAIL);
      expect(result.value.avatarUrl).toBe(AVATAR_URL);
      expect(result.value.baseCurrencyId).toBe(CURRENCY_ID);
    }
    expect(repository.findByIdCalls).toEqual([USER_ID]);
    expect(repository.updateCalls).toEqual([
      {
        userId: USER_ID,
        fullName: "Updated Name",
        theme: "light",
        locale: "es",
        timezone: "America/Montevideo",
        updatedBy: USER_ID,
      },
    ]);
    expect(observability.warnCalls).toHaveLength(0);
    expect(observability.errorCalls).toHaveLength(0);
  });

  it("returns the current profile without persisting when no editable fields are supplied", async () => {
    const repository = new FakeProfileRepository();
    repository.profile = createProfile();
    const observability = new FakeObservability();
    const useCase = new UpdateProfileUseCase(repository, observability);

    const result = await useCase.execute({ userId: USER_ID });

    expect(isOk(result)).toBe(true);
    expect(repository.findByIdCalls).toEqual([USER_ID]);
    expect(repository.updateCalls).toHaveLength(0);
    expect(observability.warnCalls).toHaveLength(0);
  });

  it("returns not found for missing or soft-deleted profiles", async () => {
    const repository = new FakeProfileRepository();
    repository.findByIdResult = ok(null);
    const observability = new FakeObservability();
    const useCase = new UpdateProfileUseCase(repository, observability);

    const result = await useCase.execute({
      userId: USER_ID,
      fullName: "Updated Name",
    });

    expect(isErr(result)).toBe(true);
    if (isErr(result)) {
      expect(result.error).toBeInstanceOf(ProfileNotFoundError);
    }
    expect(repository.updateCalls).toHaveLength(0);
    expect(observability.warnCalls).toHaveLength(1);
    expect(observability.warnCalls[0].context).toEqual(
      expect.objectContaining({
        feature: "profile",
        operation: "update_profile",
        userId: USER_ID,
        errorCode: "PROFILE_NOT_FOUND",
      }),
    );
    assertNoProfileFieldValuesLogged(observability.warnCalls[0].context);
  });

  it("maps a profile that vanished between read and update to not found", async () => {
    const repository = new FakeProfileRepository();
    repository.profile = createProfile();
    repository.updateResult = ok(null);
    const observability = new FakeObservability();
    const useCase = new UpdateProfileUseCase(repository, observability);

    const result = await useCase.execute({
      userId: USER_ID,
      theme: "light",
    });

    expect(isErr(result)).toBe(true);
    if (isErr(result)) {
      expect(result.error).toBeInstanceOf(ProfileNotFoundError);
    }
    expect(repository.updateCalls).toHaveLength(1);
    expect(observability.warnCalls).toHaveLength(1);
  });

  it.each([
    ["full name", { fullName: "a".repeat(121) }, InvalidProfileError, "INVALID_PROFILE"],
    ["theme", { theme: "system" as ProfileTheme }, InvalidProfileThemeError, "INVALID_PROFILE_THEME"],
    ["locale", { locale: "pt" as ProfileLocale }, InvalidProfileLocaleError, "INVALID_PROFILE_LOCALE"],
    ["timezone", { timezone: "UTC" }, InvalidProfileTimezoneError, "INVALID_PROFILE_TIMEZONE"],
  ])(
    "rejects invalid %s values from the domain without persisting",
    async (_label, changes, expectedError, expectedCode) => {
      const repository = new FakeProfileRepository();
      repository.profile = createProfile();
      const observability = new FakeObservability();
      const useCase = new UpdateProfileUseCase(repository, observability);

      const result = await useCase.execute({
        userId: USER_ID,
        ...changes,
      });

      expect(isErr(result)).toBe(true);
      if (isErr(result)) {
        expect(result.error).toBeInstanceOf(expectedError);
        expect(result.error.code).toBe(expectedCode);
      }
      expect(repository.updateCalls).toHaveLength(0);
      expect(observability.warnCalls).toHaveLength(1);
      expect(observability.warnCalls[0].context).toEqual(
        expect.objectContaining({
          feature: "profile",
          operation: "update_profile",
          userId: USER_ID,
          errorCode: expectedCode,
        }),
      );
      assertNoProfileFieldValuesLogged(observability.warnCalls[0].context, [
        "UTC",
        "system",
        "pt",
        "a".repeat(121),
      ]);
    },
  );

  it.each([
    ["id", "new-profile-id"],
    ["email", "attacker@example.com"],
    ["baseCurrencyId", "new-currency-id"],
    ["avatarUrl", "https://example.com/attacker.png"],
  ])(
    "rejects immutable/read-only input key %s before repository access",
    async (field, value) => {
      const repository = new FakeProfileRepository();
      repository.profile = createProfile();
      const observability = new FakeObservability();
      const useCase = new UpdateProfileUseCase(repository, observability);
      const input = {
        userId: USER_ID,
        [field]: value,
      } as unknown as UpdateProfileInput;

      const result = await useCase.execute(input);

      expect(isErr(result)).toBe(true);
      if (isErr(result)) {
        expect(result.error).toBeInstanceOf(ImmutableProfileFieldError);
        expect(result.error.code).toBe("IMMUTABLE_PROFILE_FIELD");
        if (result.error instanceof ImmutableProfileFieldError) {
          expect(result.error.field).toBe(field);
        }
      }
      expect(repository.findByIdCalls).toHaveLength(0);
      expect(repository.updateCalls).toHaveLength(0);
      expect(observability.warnCalls).toHaveLength(1);
      expect(observability.warnCalls[0].context).toEqual(
        expect.objectContaining({
          feature: "profile",
          operation: "update_profile",
          userId: USER_ID,
          errorCode: "IMMUTABLE_PROFILE_FIELD",
          immutableField: field,
        }),
      );
      assertNoProfileFieldValuesLogged(observability.warnCalls[0].context, [
        value,
      ]);
    },
  );

  it("passes persistence failures through without duplicate logging", async () => {
    const repository = new FakeProfileRepository();
    repository.profile = createProfile();
    const persistenceError = new ProfilePersistenceError();
    repository.updateResult = err(persistenceError);
    const observability = new FakeObservability();
    const useCase = new UpdateProfileUseCase(repository, observability);

    const result = await useCase.execute({
      userId: USER_ID,
      theme: "light",
    });

    expect(isErr(result)).toBe(true);
    if (isErr(result)) {
      expect(result.error).toBe(persistenceError);
    }
    expect(repository.updateCalls).toHaveLength(1);
    expect(observability.warnCalls).toHaveLength(0);
    expect(observability.errorCalls).toHaveLength(0);
  });
});
