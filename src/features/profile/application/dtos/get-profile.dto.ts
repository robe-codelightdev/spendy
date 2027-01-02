import type { Result } from "@/shared/domain/result";

import type { ProfileNotFoundError } from "../../domain/profile-not-found.error";
import type { ProfileRepositoryError } from "../ports/profile.repository.port";
import type { ProfileRecord } from "./profile-record.dto";

export type GetProfileInput = {
  userId: string;
};

export type GetProfileOutput = Result<
  ProfileRecord,
  ProfileNotFoundError | ProfileRepositoryError
>;
