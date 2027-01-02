import { describe, expect, it } from "vitest";

import { GetProfileUseCase } from "@/features/profile/application/use-cases/get-profile.use-case";
import { InvalidProfileTimezoneError } from "@/features/profile/domain/invalid-profile-timezone.error";
import { Profile } from "@/features/profile/domain/profile.entity";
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

function assertNoProfileFieldValuesLogged(context: unknown): void {
  const serialized = JSON.stringify(context);
  expect(serialized).not.toContain(EMAIL);
  expect(serialized).not.toContain(FULL_NAME);
  expect(serialized).not.toContain(AVATAR_URL);
  expect(serialized).not.toContain(TIMEZONE);
}

describe("GetProfileUseCase", () => {
  it("returns the active profile for the supplied user id", async () => {
    const repository = new FakeProfileRepository();
    repository.profile = createProfile();
    const observability = new FakeObservability();
    const useCase = new GetProfileUseCase(repository, observability);

    const result = await useCase.execute({ userId: USER_ID });

    expect(isOk(result)).toBe(true);
    if (isOk(result)) {
      expect(result.value).toEqual({
        id: USER_ID,
        email: EMAIL,
        fullName: FULL_NAME,
        avatarUrl: AVATAR_URL,
        theme: "dark",
        locale: "en",
        timezone: TIMEZONE,
        baseCurrencyId: CURRENCY_ID,
      });
      expect(result.value).not.toHaveProperty("createdAt");
      expect(result.value).not.toHaveProperty("updatedAt");
    }
    expect(repository.findByIdCalls).toEqual([USER_ID]);
    expect(observability.warnCalls).toHaveLength(0);
    expect(observability.errorCalls).toHaveLength(0);
  });

  it("returns not found when the repository has no active profile", async () => {
    const repository = new FakeProfileRepository();
    repository.findByIdResult = ok(null);
    const observability = new FakeObservability();
    const useCase = new GetProfileUseCase(repository, observability);

    const result = await useCase.execute({ userId: USER_ID });

    expect(isErr(result)).toBe(true);
    if (isErr(result)) {
      expect(result.error).toBeInstanceOf(ProfileNotFoundError);
    }
    expect(observability.warnCalls).toHaveLength(1);
    expect(observability.warnCalls[0]).toEqual({
      message: "Profile read failed",
      context: expect.objectContaining({
        feature: "profile",
        operation: "get_profile",
        userId: USER_ID,
        errorCode: "PROFILE_NOT_FOUND",
        errorName: "ProfileNotFoundError",
        errorMessage: "Profile not found",
      }),
    });
    assertNoProfileFieldValuesLogged(observability.warnCalls[0].context);
  });

  it("treats a soft-deleted profile as not found when the repository filters it out", async () => {
    const repository = new FakeProfileRepository();
    repository.findByIdResult = ok(null);
    const observability = new FakeObservability();
    const useCase = new GetProfileUseCase(repository, observability);

    const result = await useCase.execute({ userId: USER_ID });

    expect(isErr(result)).toBe(true);
    if (isErr(result)) {
      expect(result.error).toBeInstanceOf(ProfileNotFoundError);
    }
  });

  it("returns validation errors from persisted profile mapping and logs metadata", async () => {
    const repository = new FakeProfileRepository();
    repository.findByIdResult = err(new InvalidProfileTimezoneError());
    const observability = new FakeObservability();
    const useCase = new GetProfileUseCase(repository, observability);

    const result = await useCase.execute({ userId: USER_ID });

    expect(isErr(result)).toBe(true);
    if (isErr(result)) {
      expect(result.error).toBeInstanceOf(InvalidProfileTimezoneError);
    }
    expect(observability.warnCalls).toHaveLength(1);
    expect(observability.warnCalls[0].context).toEqual(
      expect.objectContaining({
        feature: "profile",
        operation: "get_profile",
        userId: USER_ID,
        errorCode: "INVALID_PROFILE_TIMEZONE",
      }),
    );
    assertNoProfileFieldValuesLogged(observability.warnCalls[0].context);
  });

  it("passes persistence failures through without duplicate logging", async () => {
    const repository = new FakeProfileRepository();
    const persistenceError = new ProfilePersistenceError();
    repository.findByIdResult = err(persistenceError);
    const observability = new FakeObservability();
    const useCase = new GetProfileUseCase(repository, observability);

    const result = await useCase.execute({ userId: USER_ID });

    expect(isErr(result)).toBe(true);
    if (isErr(result)) {
      expect(result.error).toBe(persistenceError);
    }
    expect(observability.warnCalls).toHaveLength(0);
    expect(observability.errorCalls).toHaveLength(0);
  });
});
