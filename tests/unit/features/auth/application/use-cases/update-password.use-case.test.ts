import { describe, expect, it } from "vitest";

import { UpdatePasswordUseCase } from "@/features/auth/application/use-cases/update-password.use-case";
import { AuthenticationFailedError } from "@/features/auth/domain/authentication-failed.error";
import { err, isErr, isOk } from "@/shared/domain/result";

import { FakeAuthGateway } from "../fakes/fake-auth-gateway";

describe("UpdatePasswordUseCase", () => {
  it("updates the password with forwarded input", async () => {
    const authGateway = new FakeAuthGateway();
    const useCase = new UpdatePasswordUseCase(authGateway);

    const result = await useCase.execute({ password: "new-secret-password" });

    expect(isOk(result)).toBe(true);
    expect(authGateway.updatePasswordCalls).toEqual([{ password: "new-secret-password" }]);
  });

  it("returns gateway failure", async () => {
    const authGateway = new FakeAuthGateway();
    authGateway.updatePasswordResult = err(new AuthenticationFailedError("Session expired"));
    const useCase = new UpdatePasswordUseCase(authGateway);

    const result = await useCase.execute({ password: "new-secret-password" });

    expect(isErr(result)).toBe(true);
    if (isErr(result)) {
      expect(result.error).toBeInstanceOf(AuthenticationFailedError);
    }
  });
});
