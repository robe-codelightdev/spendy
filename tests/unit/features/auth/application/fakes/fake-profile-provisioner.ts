import type {
  EnsureInitialProfileInput,
  ProfileProvisioner,
} from "@/features/auth/application/ports/profile-provisioner.port";
import type { ProfileProvisioningError } from "@/features/auth/domain/profile-provisioning.error";
import { ok, type Result } from "@/shared/domain/result";

export class FakeProfileProvisioner implements ProfileProvisioner {
  calls: EnsureInitialProfileInput[] = [];
  result: Result<void, ProfileProvisioningError> = ok(undefined);

  async ensureInitialProfile(
    input: EnsureInitialProfileInput,
  ): Promise<Result<void, ProfileProvisioningError>> {
    this.calls.push(input);
    return this.result;
  }
}
