import type { Observability } from "@/shared/application/ports/observability.port";
import type { DomainError } from "@/shared/domain/domain-error.error";
import { err, isErr, ok } from "@/shared/domain/result";

import { ProfileNotFoundError } from "../../domain/profile-not-found.error";
import { ProfilePersistenceError } from "../../domain/profile-persistence.error";
import type {
  GetProfileInput,
  GetProfileOutput,
} from "../dtos/get-profile.dto";
import { toProfileRecord } from "../dtos/profile-record.dto";
import type { ProfileRepository } from "../ports/profile.repository.port";

export class GetProfileUseCase {
  constructor(
    private readonly profileRepository: ProfileRepository,
    private readonly observability: Observability,
  ) {}

  async execute(input: GetProfileInput): Promise<GetProfileOutput> {
    const profileResult = await this.profileRepository.findById(input.userId);
    if (isErr(profileResult)) {
      if (!(profileResult.error instanceof ProfilePersistenceError)) {
        this.logFailure("Profile read failed", input.userId, profileResult.error);
      }
      return err(profileResult.error);
    }

    if (!profileResult.value) {
      const error = new ProfileNotFoundError();
      this.logFailure("Profile read failed", input.userId, error);
      return err(error);
    }

    return ok(toProfileRecord(profileResult.value));
  }

  private logFailure(
    message: string,
    userId: string,
    error: DomainError,
  ): void {
    this.observability.warn(message, {
      feature: "profile",
      operation: "get_profile",
      userId,
      errorCode: error.code,
      errorName: error.name,
      errorMessage: error.message,
    });
  }
}
