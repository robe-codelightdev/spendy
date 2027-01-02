import { err, isErr, ok, type Result } from "@/shared/domain/result";

import type {
  ProfileRepository,
  ProfileRepositoryError,
  UpdateProfileRecordInput,
} from "@/features/profile/application/ports/profile.repository.port";
import { Profile } from "@/features/profile/domain/profile.entity";

export class FakeProfileRepository implements ProfileRepository {
  profile: Profile | null = null;
  findByIdResult: Result<Profile | null, ProfileRepositoryError> | null = null;
  updateResult: Result<Profile | null, ProfileRepositoryError> | null = null;
  findByIdCalls: string[] = [];
  updateCalls: UpdateProfileRecordInput[] = [];

  async findById(
    userId: string,
  ): Promise<Result<Profile | null, ProfileRepositoryError>> {
    this.findByIdCalls.push(userId);
    if (this.findByIdResult) {
      return this.findByIdResult;
    }
    if (!this.profile || this.profile.id !== userId) {
      return ok(null);
    }
    return ok(this.profile);
  }

  async update(
    input: UpdateProfileRecordInput,
  ): Promise<Result<Profile | null, ProfileRepositoryError>> {
    this.updateCalls.push(input);
    if (this.updateResult) {
      return this.updateResult;
    }
    if (!this.profile || this.profile.id !== input.userId) {
      return ok(null);
    }

    const updatedResult = Profile.create({
      id: this.profile.id,
      email: this.profile.email,
      fullName: input.fullName,
      avatarUrl: this.profile.avatarUrl,
      theme: input.theme,
      locale: input.locale,
      timezone: input.timezone,
      baseCurrencyId: this.profile.baseCurrencyId,
    });
    if (isErr(updatedResult)) {
      return err(updatedResult.error);
    }

    this.profile = updatedResult.value;
    return ok(this.profile);
  }
}
