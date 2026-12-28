import { describe, expect, it } from "vitest";

import { LogoutUseCase } from "@/features/auth/application/use-cases/logout.use-case";
import { AuthGatewayError } from "@/features/auth/domain/auth-gateway.error";
import { err, isErr, isOk } from "@/shared/domain/result";

import { FakeAuthGateway } from "../fakes/fake-auth-gateway";

describe("LogoutUseCase", () => {
  it("signs out the current session", async () => {
    const authGateway = new FakeAuthGateway();
    const useCase = new LogoutUseCase(authGateway);

    const result = await useCase.execute();

    expect(isOk(result)).toBe(true);
    expect(authGateway.signOutCalls).toBe(1);
  });

  it("returns gateway failure", async () => {
    const authGateway = new FakeAuthGateway();
    authGateway.signOutResult = err(new AuthGatewayError("Could not sign out"));
    const useCase = new LogoutUseCase(authGateway);

    const result = await useCase.execute();

    expect(isErr(result)).toBe(true);
    if (isErr(result)) {
      expect(result.error).toBeInstanceOf(AuthGatewayError);
    }
  });
});
