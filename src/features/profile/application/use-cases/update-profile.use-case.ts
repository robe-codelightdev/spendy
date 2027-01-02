import type { Observability } from "@/shared/application/ports/observability.port";
import type { DomainError } from "@/shared/domain/domain-error.error";
import { err, isErr, ok } from "@/shared/domain/result";

import { ImmutableProfileFieldError } from "../../domain/immutable-profile-field.error";
import type { ProfileUpdateChanges } from "../../domain/profile.entity";
import { ProfileNotFoundError } from "../../domain/profile-not-found.error";
import { ProfilePersistenceError } from "../../domain/profile-persistence.error";
import type {
  UpdateProfileInput,
  UpdateProfileOutput,
} from "../dtos/update-profile.dto";
import { toProfileRecord } from "../dtos/profile-record.dto";
import type { ProfileRepository } from "../ports/profile.repository.port";

const IMMUTABLE_PROFILE_FIELDS = [
  "id",
  "email",
  "baseCurrencyId",
  "avatarUrl",
] as const;

function findImmutableInputField(input: UpdateProfileInput): string | null {
  const record = input as Record<string, unknown>;
  for (const field of IMMUTABLE_PROFILE_FIELDS) {
    if (Object.prototype.hasOwnProperty.call(record, field)) {
      return field;
    }
  }
  return null;
}

export class UpdateProfileUseCase {
  constructor(
    private readonly profileRepository: ProfileRepository,
    private readonly observability: Observability,
  ) {}

  async execute(input: UpdateProfileInput): Promise<UpdateProfileOutput> {
    const immutableField = findImmutableInputField(input);
    if (immutableField) {
      const error = new ImmutableProfileFieldError(immutableField);
      this.logFailure("Profile update failed", input.userId, error, {
        immutableField,
      });
      return err(error);
    }

    const findResult = await this.profileRepository.findById(input.userId);
    if (isErr(findResult)) {
      if (!(findResult.error instanceof ProfilePersistenceError)) {
        this.logFailure("Profile update failed", input.userId, findResult.error);
      }
      return err(findResult.error);
    }

    if (!findResult.value) {
      const error = new ProfileNotFoundError();
      this.logFailure("Profile update failed", input.userId, error);
      return err(error);
    }

    const currentProfile = findResult.value;
    const changes: ProfileUpdateChanges = {};
    if (input.fullName !== undefined) {
      changes.fullName = input.fullName;
    }
    if (input.theme !== undefined) {
      changes.theme = input.theme;
    }
    if (input.locale !== undefined) {
      changes.locale = input.locale;
    }
    if (input.timezone !== undefined) {
      changes.timezone = input.timezone;
    }

    if (Object.keys(changes).length === 0) {
      return ok(toProfileRecord(currentProfile));
    }

    const updateResult = currentProfile.update(changes);
    if (isErr(updateResult)) {
      this.logFailure("Profile update failed", input.userId, updateResult.error);
      return err(updateResult.error);
    }

    const updatedProfile = updateResult.value;
    const persistResult = await this.profileRepository.update({
      userId: input.userId,
      fullName: updatedProfile.fullName,
      theme: updatedProfile.theme,
      locale: updatedProfile.locale,
      timezone: updatedProfile.timezone,
      updatedBy: input.userId,
    });
    if (isErr(persistResult)) {
      if (!(persistResult.error instanceof ProfilePersistenceError)) {
        this.logFailure(
          "Profile update failed",
          input.userId,
          persistResult.error,
        );
      }
      return err(persistResult.error);
    }

    if (!persistResult.value) {
      const error = new ProfileNotFoundError();
      this.logFailure("Profile update failed", input.userId, error);
      return err(error);
    }

    return ok(toProfileRecord(persistResult.value));
  }

  private logFailure(
    message: string,
    userId: string,
    error: DomainError,
    extraContext: Record<string, unknown> = {},
  ): void {
    this.observability.warn(message, {
      feature: "profile",
      operation: "update_profile",
      userId,
      errorCode: error.code,
      errorName: error.name,
      errorMessage: error.message,
      ...extraContext,
    });
  }
}
