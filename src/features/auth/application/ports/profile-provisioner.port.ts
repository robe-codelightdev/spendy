import type { Result } from "@/shared/domain/result";

import type { ProfileProvisioningError } from "../../domain/profile-provisioning.error";

export type EnsureInitialProfileInput = {
  userId: string;
  email: string;
};

export interface ProfileProvisioner {
  ensureInitialProfile(
    input: EnsureInitialProfileInput,
  ): Promise<Result<void, ProfileProvisioningError>>;
}
