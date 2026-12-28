import { describe, expect, it } from "vitest";

import { RequestPasswordResetUseCase } from "@/features/auth/application/use-cases/request-password-reset.use-case";
import { AuthGatewayError } from "@/features/auth/domain/auth-gateway.error";
import { err, isErr, isOk } from "@/shared/domain/result";

import { FakeAuthGateway } from "../fakes/fake-auth-gateway";

describe("RequestPasswordResetUseCase", () => {
  it("requests a password reset email with forwarded input", async () => {
    const authGateway = new FakeAuthGateway();
    const useCase = new RequestPasswordResetUseCase(authGateway);

    const result = await useCase.execute({
      email: "person@example.com",
      redirectTo: "https://spendy.app/auth/callback?next=/reset-password",
    });

    expect(isOk(result)).toBe(true);
    expect(authGateway.sendPasswordResetEmailCalls).toEqual([
      {
        email: "person@example.com",
        redirectTo: "https://spendy.app/auth/callback?next=/reset-password",
      },
    ]);
  });

  it("returns gateway failure", async () => {
    const authGateway = new FakeAuthGateway();
    authGateway.sendPasswordResetEmailResult = err(new AuthGatewayError("Rate limited"));
    const useCase = new RequestPasswordResetUseCase(authGateway);

    const result = await useCase.execute({
      email: "person@example.com",
      redirectTo: "https://spendy.app/auth/callback?next=/reset-password",
    });

    expect(isErr(result)).toBe(true);
    if (isErr(result)) {
      expect(result.error).toBeInstanceOf(AuthGatewayError);
      expect(result.error.message).toBe("Rate limited");
    }
  });
});
