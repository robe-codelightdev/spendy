import { describe, expect, it, vi } from "vitest";

import { LoginWithPasswordUseCase } from "@/features/auth/application/use-cases/login-with-password.use-case";
import { AuthGatewayError } from "@/features/auth/domain/auth-gateway.error";
import { AuthenticationFailedError } from "@/features/auth/domain/authentication-failed.error";
import { InvalidAuthUserError } from "@/features/auth/domain/invalid-auth-user.error";
import { ProfileProvisioningError } from "@/features/auth/domain/profile-provisioning.error";
import { err, isErr, isOk } from "@/shared/domain/result";

import { FakeAuthGateway } from "../fakes/fake-auth-gateway";
import { FakeObservability } from "../fakes/fake-observability";
import { FakeProfileProvisioner } from "../fakes/fake-profile-provisioner";

describe("LoginWithPasswordUseCase", () => {
  it("signs in and provisions the initial profile", async () => {
    const authGateway = new FakeAuthGateway();
    const profileProvisioner = new FakeProfileProvisioner();
    const observability = new FakeObservability();
    const useCase = new LoginWithPasswordUseCase(
      authGateway,
      profileProvisioner,
      observability,
    );

    const result = await useCase.execute({
      email: "person@example.com",
      password: "secret-password",
    });

    expect(isOk(result)).toBe(true);
    if (isOk(result)) {
      expect(result.value.id).toBe("550e8400-e29b-41d4-a716-446655440000");
      expect(result.value.email).toBe("person@example.com");
    }
    expect(authGateway.signInWithPasswordCalls).toEqual([
      { email: "person@example.com", password: "secret-password" },
    ]);
    expect(profileProvisioner.calls).toEqual([
      { userId: "550e8400-e29b-41d4-a716-446655440000", email: "person@example.com" },
    ]);
    expect(authGateway.signOutCurrentSessionCalls).toBe(0);
    expect(observability.errorCalls).toEqual([]);
  });

  it("returns auth failure, logs it, and does not provision profile or sign out", async () => {
    const authGateway = new FakeAuthGateway();
    authGateway.signInWithPasswordResult = err(new AuthenticationFailedError("Invalid credentials"));
    const profileProvisioner = new FakeProfileProvisioner();
    const observability = new FakeObservability();
    const useCase = new LoginWithPasswordUseCase(
      authGateway,
      profileProvisioner,
      observability,
    );

    const result = await useCase.execute({
      email: "person@example.com",
      password: "wrong-password",
    });

    expect(isErr(result)).toBe(true);
    if (isErr(result)) {
      expect(result.error).toBeInstanceOf(AuthenticationFailedError);
      expect(result.error.message).toBe("Invalid credentials");
    }
    expect(profileProvisioner.calls).toEqual([]);
    expect(authGateway.signOutCurrentSessionCalls).toBe(0);
    expect(observability.errorCalls).toEqual([
      {
        message: "Password login failed",
        context: {
          feature: "auth",
          operation: "login_with_password",
          errorCode: "AUTHENTICATION_FAILED",
          errorName: "AuthenticationFailedError",
          errorMessage: "Invalid credentials",
        },
      },
    ]);
  });

  it("returns provisioning failure after successful authentication and signs out", async () => {
    const authGateway = new FakeAuthGateway();
    const profileProvisioner = new FakeProfileProvisioner();
    const originalError = new ProfileProvisioningError("Could not create profile");
    profileProvisioner.result = err(originalError);
    const observability = new FakeObservability();
    const useCase = new LoginWithPasswordUseCase(
      authGateway,
      profileProvisioner,
      observability,
    );

    const result = await useCase.execute({
      email: "person@example.com",
      password: "secret-password",
    });

    expect(isErr(result)).toBe(true);
    if (isErr(result)) {
      expect(result.error).toBe(originalError);
    }
    expect(authGateway.signInWithPasswordCalls).toHaveLength(1);
    expect(profileProvisioner.calls).toHaveLength(1);
    expect(authGateway.signOutCurrentSessionCalls).toBe(1);
    expect(authGateway.signOutCalls).toBe(0);
    expect(observability.errorCalls).toHaveLength(1);
    expect(observability.errorCalls[0]?.context).toMatchObject({
      operation: "login_with_password",
      errorCode: "PROFILE_PROVISIONING_FAILED",
      errorName: "ProfileProvisioningError",
    });
  });

  it("returns invalid auth user error when gateway returns invalid identity and signs out", async () => {
    const authGateway = new FakeAuthGateway();
    authGateway.signInWithPasswordResult = {
      ok: true,
      value: { id: "not-a-uuid", email: "person@example.com" },
    };
    const profileProvisioner = new FakeProfileProvisioner();
    const observability = new FakeObservability();
    const useCase = new LoginWithPasswordUseCase(
      authGateway,
      profileProvisioner,
      observability,
    );

    const result = await useCase.execute({
      email: "person@example.com",
      password: "secret-password",
    });

    expect(isErr(result)).toBe(true);
    if (isErr(result)) {
      expect(result.error).toBeInstanceOf(InvalidAuthUserError);
    }
    expect(profileProvisioner.calls).toEqual([]);
    expect(authGateway.signOutCurrentSessionCalls).toBe(1);
    expect(authGateway.signOutCalls).toBe(0);
    expect(observability.errorCalls[0]?.context).toMatchObject({
      errorCode: "INVALID_AUTH_USER",
      errorName: "InvalidAuthUserError",
    });
  });

  it("preserves the original error and logs when cleanup sign-out fails", async () => {
    const authGateway = new FakeAuthGateway();
    authGateway.signOutCurrentSessionResult = err(new AuthGatewayError("Sign-out failed"));
    const profileProvisioner = new FakeProfileProvisioner();
    const originalError = new ProfileProvisioningError("Could not create profile");
    profileProvisioner.result = err(originalError);
    const observability = new FakeObservability();
    const useCase = new LoginWithPasswordUseCase(
      authGateway,
      profileProvisioner,
      observability,
    );

    const result = await useCase.execute({
      email: "person@example.com",
      password: "secret-password",
    });

    expect(isErr(result)).toBe(true);
    if (isErr(result)) {
      expect(result.error).toBe(originalError);
    }
    expect(authGateway.signOutCurrentSessionCalls).toBe(1);
    expect(authGateway.signOutCalls).toBe(0);
    expect(observability.errorCalls).toHaveLength(2);
    expect(observability.errorCalls[1]).toEqual({
      message: "Password login session cleanup failed",
      context: {
        feature: "auth",
        operation: "login_with_password",
        originalErrorCode: "PROFILE_PROVISIONING_FAILED",
        errorCode: "AUTH_GATEWAY_ERROR",
        errorName: "AuthGatewayError",
        errorMessage: "Sign-out failed",
      },
    });
  });

  it("preserves the original error and logs when cleanup sign-out throws", async () => {
    const authGateway = new FakeAuthGateway();
    vi.spyOn(authGateway, "signOutCurrentSession").mockRejectedValue(
      new Error("Gateway crashed"),
    );
    const profileProvisioner = new FakeProfileProvisioner();
    const originalError = new ProfileProvisioningError("Could not create profile");
    profileProvisioner.result = err(originalError);
    const observability = new FakeObservability();
    const useCase = new LoginWithPasswordUseCase(
      authGateway,
      profileProvisioner,
      observability,
    );

    const result = await useCase.execute({
      email: "person@example.com",
      password: "secret-password",
    });

    expect(isErr(result)).toBe(true);
    if (isErr(result)) {
      expect(result.error).toBe(originalError);
    }
    expect(observability.errorCalls).toHaveLength(2);
    expect(observability.errorCalls[1]).toEqual({
      message: "Password login session cleanup failed",
      context: {
        feature: "auth",
        operation: "login_with_password",
        originalErrorCode: "PROFILE_PROVISIONING_FAILED",
        errorName: "Error",
        errorMessage: "Gateway crashed",
      },
    });
  });
});
