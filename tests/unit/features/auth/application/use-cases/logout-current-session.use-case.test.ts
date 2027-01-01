import { describe, expect, it } from "vitest";

import { LogoutCurrentSessionUseCase } from "@/features/auth/application/use-cases/logout-current-session.use-case";
import { AuthGatewayError } from "@/features/auth/domain/auth-gateway.error";
import { err, isErr, isOk } from "@/shared/domain/result";

import { FakeAuthGateway } from "../fakes/fake-auth-gateway";

describe("LogoutCurrentSessionUseCase", () => {
  it("signs out only the current session", async () => {
    const authGateway = new FakeAuthGateway();
    const useCase = new LogoutCurrentSessionUseCase(authGateway);

    const result = await useCase.execute();

    expect(isOk(result)).toBe(true);
    expect(authGateway.signOutCurrentSessionCalls).toBe(1);
    expect(authGateway.signOutCalls).toBe(0);
  });

  it("returns gateway failure", async () => {
    const authGateway = new FakeAuthGateway();
    authGateway.signOutCurrentSessionResult = err(
      new AuthGatewayError("Could not sign out the current session"),
    );
    const useCase = new LogoutCurrentSessionUseCase(authGateway);

    const result = await useCase.execute();

    expect(isErr(result)).toBe(true);
    if (isErr(result)) {
      expect(result.error).toBeInstanceOf(AuthGatewayError);
    }
  });
});
