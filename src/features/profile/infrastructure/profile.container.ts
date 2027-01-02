import { db } from "@/shared/infrastructure/db/client";
import { observability } from "@/shared/infrastructure/observability/default-observability";

import { GetProfileUseCase } from "../application/use-cases/get-profile.use-case";
import { UpdateProfileUseCase } from "../application/use-cases/update-profile.use-case";
import { DrizzleProfileRepository } from "./drizzle-profile.repository";

export function createProfileContainer() {
  const profileRepository = new DrizzleProfileRepository(db, observability);

  return {
    getProfileUseCase: new GetProfileUseCase(profileRepository, observability),
    updateProfileUseCase: new UpdateProfileUseCase(
      profileRepository,
      observability,
    ),
  };
}
