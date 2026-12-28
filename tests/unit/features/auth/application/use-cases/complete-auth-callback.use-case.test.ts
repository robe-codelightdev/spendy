import { describe, expect, it } from "vitest";

import { CompleteAuthCallbackUseCase } from "@/features/auth/application/use-cases/complete-auth-callback.use-case";
import { AuthenticationFailedError } from "@/features/auth/domain/authentication-failed.error";
import { InvalidAuthUserError } from "@/features/auth/domain/invalid-auth-user.error";
import { ProfileProvisioningError } from "@/features/auth/domain/profile-provisioning.error";
import { err, isErr, isOk } from "@/shared/domain/result";

import { FakeAuthGateway } from "../fakes/fake-auth-gateway";
import { FakeProfileProvisioner } from "../fakes/fake-profile-provisioner";

describe("CompleteAuthCallbackUseCase", () => {
  it("exchanges the code and provisions the initial profile", async () => {
    const authGateway = new FakeAuthGateway();
    const profileProvisioner = new FakeProfileProvisioner();
    const useCase = new CompleteAuthCallbackUseCase(authGateway, profileProvisioner);

    const result = await useCase.execute({ code: "auth-code" });

    expect(isOk(result)).toBe(true);
    if (isOk(result)) {
      expect(result.value.id).toBe("550e8400-e29b-41d4-a716-446655440000");
    }
    expect(authGateway.exchangeCodeForSessionCalls).toEqual([{ code: "auth-code" }]);
    expect(profileProvisioner.calls).toEqual([
      { userId: "550e8400-e29b-41d4-a716-446655440000", email: "person@example.com" },
    ]);
  });

  it("returns auth failure and does not provision profile", async () => {
    const authGateway = new FakeAuthGateway();
    authGateway.exchangeCodeForSessionResult = err(new AuthenticationFailedError("Invalid code"));
    const profileProvisioner = new FakeProfileProvisioner();
    const useCase = new CompleteAuthCallbackUseCase(authGateway, profileProvisioner);

    const result = await useCase.execute({ code: "bad-code" });

    expect(isErr(result)).toBe(true);
    if (isErr(result)) {
      expect(result.error).toBeInstanceOf(AuthenticationFailedError);
    }
    expect(profileProvisioner.calls).toEqual([]);
  });

  it("returns provisioning failure after successful exchange", async () => {
    const authGateway = new FakeAuthGateway();
    const profileProvisioner = new FakeProfileProvisioner();
    profileProvisioner.result = err(new ProfileProvisioningError("Could not create profile"));
    const useCase = new CompleteAuthCallbackUseCase(authGateway, profileProvisioner);

    const result = await useCase.execute({ code: "auth-code" });

    expect(isErr(result)).toBe(true);
    if (isErr(result)) {
      expect(result.error).toBeInstanceOf(ProfileProvisioningError);
    }
    expect(authGateway.exchangeCodeForSessionCalls).toHaveLength(1);
    expect(profileProvisioner.calls).toHaveLength(1);
  });

  it("returns invalid auth user error for invalid gateway identity", async () => {
    const authGateway = new FakeAuthGateway();
    authGateway.exchangeCodeForSessionResult = {
      ok: true,
      value: { id: "not-a-uuid", email: "person@example.com" },
    };
    const profileProvisioner = new FakeProfileProvisioner();
    const useCase = new CompleteAuthCallbackUseCase(authGateway, profileProvisioner);

    const result = await useCase.execute({ code: "auth-code" });

    expect(isErr(result)).toBe(true);
    if (isErr(result)) {
      expect(result.error).toBeInstanceOf(InvalidAuthUserError);
    }
    expect(profileProvisioner.calls).toEqual([]);
  });
});
