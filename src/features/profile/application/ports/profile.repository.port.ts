import type { Result } from "@/shared/domain/result";

import type {
  Profile,
  ProfileLocale,
  ProfileTheme,
  ProfileValidationError,
} from "../../domain/profile.entity";
import type { ProfilePersistenceError } from "../../domain/profile-persistence.error";

export type ProfileRepositoryError =
  | ProfilePersistenceError
  | ProfileValidationError;

export type UpdateProfileRecordInput = {
  userId: string;
  fullName: string | null;
  theme: ProfileTheme;
  locale: ProfileLocale;
  timezone: string;
  updatedBy: string;
};

export interface ProfileRepository {
  findById(
    userId: string,
  ): Promise<Result<Profile | null, ProfileRepositoryError>>;

  update(
    input: UpdateProfileRecordInput,
  ): Promise<Result<Profile | null, ProfileRepositoryError>>;
}
