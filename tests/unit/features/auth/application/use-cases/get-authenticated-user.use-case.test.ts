import { describe, expect, it } from "vitest";

import { GetAuthenticatedUserUseCase } from "@/features/auth/application/use-cases/get-authenticated-user.use-case";
import { AuthGatewayError } from "@/features/auth/domain/auth-gateway.error";
import { InvalidAuthUserError } from "@/features/auth/domain/invalid-auth-user.error";
import { err, isErr, isOk, ok } from "@/shared/domain/result";

import { FakeAuthGateway } from "../fakes/fake-auth-gateway";

describe("GetAuthenticatedUserUseCase", () => {
  it("returns the validated authenticated user", async () => {
    const authGateway = new FakeAuthGateway();
    authGateway.getUserResult = ok({
      id: "550e8400-e29b-41d4-a716-446655440000",
      email: "person@example.com",
    });
    const useCase = new GetAuthenticatedUserUseCase(authGateway);

    const result = await useCase.execute();

    expect(isOk(result)).toBe(true);
    if (isOk(result)) {
      expect(result.value?.id).toBe("550e8400-e29b-41d4-a716-446655440000");
      expect(result.value?.email).toBe("person@example.com");
    }
    expect(authGateway.getUserCalls).toBe(1);
  });

  it("returns null when there is no active session", async () => {
    const authGateway = new FakeAuthGateway();
    authGateway.getUserResult = ok(null);
    const useCase = new GetAuthenticatedUserUseCase(authGateway);

    const result = await useCase.execute();

    expect(isOk(result)).toBe(true);
    if (isOk(result)) {
      expect(result.value).toBeNull();
    }
  });

  it("returns gateway failure when lookup fails", async () => {
    const authGateway = new FakeAuthGateway();
    authGateway.getUserResult = err(new AuthGatewayError("Lookup failed"));
    const useCase = new GetAuthenticatedUserUseCase(authGateway);

    const result = await useCase.execute();

    expect(isErr(result)).toBe(true);
    if (isErr(result)) {
      expect(result.error).toBeInstanceOf(AuthGatewayError);
    }
  });

  it("returns invalid auth user error for invalid identity", async () => {
    const authGateway = new FakeAuthGateway();
    authGateway.getUserResult = ok({ id: "bad-id", email: "person@example.com" });
    const useCase = new GetAuthenticatedUserUseCase(authGateway);

    const result = await useCase.execute();

    expect(isErr(result)).toBe(true);
    if (isErr(result)) {
      expect(result.error).toBeInstanceOf(InvalidAuthUserError);
    }
  });
});
