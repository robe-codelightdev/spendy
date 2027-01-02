import type { Result } from "@/shared/domain/result";

import type { ImmutableProfileFieldError } from "../../domain/immutable-profile-field.error";
import type {
  ProfileLocale,
  ProfileTheme,
} from "../../domain/profile.entity";
import type { ProfileNotFoundError } from "../../domain/profile-not-found.error";
import type { ProfileRepositoryError } from "../ports/profile.repository.port";
import type { ProfileRecord } from "./profile-record.dto";

export type UpdateProfileInput = {
  userId: string;
  fullName?: string | null;
  theme?: ProfileTheme;
  locale?: ProfileLocale;
  timezone?: string;
};

export type UpdateProfileOutput = Result<
  ProfileRecord,
  ProfileNotFoundError | ImmutableProfileFieldError | ProfileRepositoryError
>;
