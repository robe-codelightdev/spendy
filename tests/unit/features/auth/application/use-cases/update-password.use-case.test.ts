import { describe, expect, it } from "vitest";

import { UpdatePasswordUseCase } from "@/features/auth/application/use-cases/update-password.use-case";
import { AuthGatewayError } from "@/features/auth/domain/auth-gateway.error";
import { AuthenticationFailedError } from "@/features/auth/domain/authentication-failed.error";
import { err, isErr, isOk } from "@/shared/domain/result";

import { FakeAuthGateway } from "../fakes/fake-auth-gateway";
import { FakeObservability } from "../fakes/fake-observability";

describe("UpdatePasswordUseCase", () => {
  it("updates the password and revokes other sessions", async () => {
    const authGateway = new FakeAuthGateway();
    const observability = new FakeObservability();
    const useCase = new UpdatePasswordUseCase(authGateway, observability);

    const result = await useCase.execute({ password: "new-secret-password" });

    expect(isOk(result)).toBe(true);
    expect(authGateway.updatePasswordCalls).toEqual([
      { password: "new-secret-password" },
    ]);
    expect(authGateway.signOutOtherSessionsCalls).toBe(1);
    expect(observability.errorCalls).toHaveLength(0);
  });

  it("returns gateway failure without revoking other sessions", async () => {
    const authGateway = new FakeAuthGateway();
    authGateway.updatePasswordResult = err(
      new AuthenticationFailedError("Session expired"),
    );
    const observability = new FakeObservability();
    const useCase = new UpdatePasswordUseCase(authGateway, observability);

    const result = await useCase.execute({ password: "new-secret-password" });

    expect(isErr(result)).toBe(true);
    if (isErr(result)) {
      expect(result.error).toBeInstanceOf(AuthenticationFailedError);
    }
    expect(authGateway.signOutOtherSessionsCalls).toBe(0);
  });

  it("logs a failed other-session revocation without failing the password update", async () => {
    const authGateway = new FakeAuthGateway();
    authGateway.signOutOtherSessionsResult = err(
      new AuthGatewayError("Provider unavailable"),
    );
    const observability = new FakeObservability();
    const useCase = new UpdatePasswordUseCase(authGateway, observability);

    const result = await useCase.execute({ password: "new-secret-password" });

    expect(isOk(result)).toBe(true);
    expect(authGateway.signOutOtherSessionsCalls).toBe(1);
    expect(observability.errorCalls).toEqual([
      {
        message: "Password update session revocation failed",
        context: {
          feature: "auth",
          operation: "update_password",
          errorCode: "AUTH_GATEWAY_ERROR",
          errorName: "AuthGatewayError",
          errorMessage: "Provider unavailable",
        },
      },
    ]);
  });

  it("logs an unexpected revocation failure without exposing the password", async () => {
    const authGateway = new FakeAuthGateway();
    authGateway.signOutOtherSessions = async () => {
      throw new Error("Unexpected revocation failure");
    };
    const observability = new FakeObservability();
    const useCase = new UpdatePasswordUseCase(authGateway, observability);

    const result = await useCase.execute({ password: "super-secret-password" });

    expect(isOk(result)).toBe(true);
    expect(observability.errorCalls).toHaveLength(1);
    expect(observability.errorCalls[0]?.message).toBe(
      "Password update session revocation failed",
    );
    expect(JSON.stringify(observability.errorCalls)).not.toContain(
      "super-secret-password",
    );
  });
});
