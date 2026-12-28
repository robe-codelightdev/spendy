import type { Result } from "@/shared/domain/result";

import type { AuthUser } from "../../domain/auth-user.entity";
import type { AuthGatewayError } from "../../domain/auth-gateway.error";
import type { AuthenticationFailedError } from "../../domain/authentication-failed.error";
import type { InvalidAuthUserError } from "../../domain/invalid-auth-user.error";
import type { ProfileProvisioningError } from "../../domain/profile-provisioning.error";

export type LoginWithPasswordInput = {
  email: string;
  password: string;
};

export type LoginWithPasswordOutput = Result<
  AuthUser,
  | AuthenticationFailedError
  | AuthGatewayError
  | InvalidAuthUserError
  | ProfileProvisioningError
>;
