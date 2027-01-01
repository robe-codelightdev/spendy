import { AuthApiError } from "@supabase/supabase-js";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { createServerClientMock, clients, dbMock, dbSelectMock, observabilityMock } = vi.hoisted(
  () => {
    const clients: Array<{
      auth: {
        signInWithPassword: ReturnType<typeof vi.fn>;
        resetPasswordForEmail: ReturnType<typeof vi.fn>;
        updateUser: ReturnType<typeof vi.fn>;
        signOut: ReturnType<typeof vi.fn>;
        exchangeCodeForSession: ReturnType<typeof vi.fn>;
        getUser: ReturnType<typeof vi.fn>;
      };
    }> = [];

    const createServerClientMock = vi.fn(async () => {
      const client = {
        auth: {
          signInWithPassword: vi.fn(),
          resetPasswordForEmail: vi.fn(),
          updateUser: vi.fn(),
          signOut: vi.fn(),
          exchangeCodeForSession: vi.fn(),
          getUser: vi.fn(),
        },
      };
      clients.push(client);
      return client;
    });

    const dbSelectMock = vi.fn();
    const dbMock = {
      select: dbSelectMock,
    };

    const observabilityMock = {
      info: vi.fn(),
      warn: vi.fn(),
      error: vi.fn(),
    };

    return { createServerClientMock, clients, dbMock, dbSelectMock, observabilityMock };
  },
);

vi.mock("@/shared/infrastructure/supabase/server-client", () => ({
  createSupabaseServerClient: createServerClientMock,
}));

vi.mock("@/shared/infrastructure/db/client", () => ({
  db: dbMock,
}));

vi.mock("@/shared/infrastructure/observability/default-observability", () => ({
  observability: observabilityMock,
}));

import { createAuthContainer } from "@/features/auth/infrastructure/auth.container";
import { isErr, isOk } from "@/shared/domain/result";

const USER = {
  id: "550e8400-e29b-41d4-a716-446655440000",
  email: "person@example.com",
  app_metadata: {},
  user_metadata: {},
  aud: "authenticated",
  created_at: "2026-01-01T00:00:00.000Z",
};

function mockExistingProfileLookup() {
  const limit = vi.fn().mockResolvedValue([{ id: USER.id }]);
  const where = vi.fn(() => ({ limit }));
  const from = vi.fn(() => ({ where }));

  dbSelectMock.mockReturnValue({ from });

  return { from, limit, where };
}

beforeEach(() => {
  createServerClientMock.mockClear();
  clients.length = 0;
  dbSelectMock.mockReset();
  observabilityMock.info.mockReset();
  observabilityMock.warn.mockReset();
  observabilityMock.error.mockReset();
  mockExistingProfileLookup();
});

describe("createAuthContainer", () => {
  it("creates a fresh Supabase server client for each container", async () => {
    await createAuthContainer();
    await createAuthContainer();

    expect(createServerClientMock).toHaveBeenCalledTimes(2);
    expect(clients).toHaveLength(2);
    expect(clients[0]).not.toBe(clients[1]);
  });

  it("returns all seven auth use cases", async () => {
    const container = await createAuthContainer();

    expect(Object.keys(container).sort()).toEqual([
      "completeAuthCallbackUseCase",
      "getAuthenticatedUserUseCase",
      "loginWithPasswordUseCase",
      "logoutCurrentSessionUseCase",
      "logoutUseCase",
      "requestPasswordResetUseCase",
      "updatePasswordUseCase",
    ]);
  });

  it("wires authenticated-user lookup through the container gateway", async () => {
    const container = await createAuthContainer();
    clients[0].auth.getUser.mockResolvedValue({
      data: { user: USER },
      error: null,
    });

    const result = await container.getAuthenticatedUserUseCase.execute();

    expect(clients[0].auth.getUser).toHaveBeenCalledTimes(1);
    expect(isOk(result)).toBe(true);
    if (isOk(result)) {
      expect(result.value?.id).toBe(USER.id);
      expect(result.value?.email).toBe(USER.email);
    }
  });

  it("wires password sign-in through the container gateway and profile provisioner", async () => {
    const container = await createAuthContainer();
    clients[0].auth.signInWithPassword.mockResolvedValue({
      data: { user: USER, session: {} },
      error: null,
    });

    const result = await container.loginWithPasswordUseCase.execute({
      email: USER.email,
      password: "secret-password",
    });

    expect(clients[0].auth.signInWithPassword).toHaveBeenCalledWith({
      email: USER.email,
      password: "secret-password",
    });
    expect(dbSelectMock).toHaveBeenCalledTimes(1);
    expect(isOk(result)).toBe(true);
    if (isOk(result)) {
      expect(result.value.id).toBe(USER.id);
      expect(result.value.email).toBe(USER.email);
    }
  });

  it("wires auth callback completion through the container gateway and profile provisioner", async () => {
    const container = await createAuthContainer();
    clients[0].auth.exchangeCodeForSession.mockResolvedValue({
      data: { user: USER, session: {} },
      error: null,
    });

    const result = await container.completeAuthCallbackUseCase.execute({
      code: "auth-code",
    });

    expect(clients[0].auth.exchangeCodeForSession).toHaveBeenCalledWith(
      "auth-code",
    );
    expect(dbSelectMock).toHaveBeenCalledTimes(1);
    expect(isOk(result)).toBe(true);
    if (isOk(result)) {
      expect(result.value.id).toBe(USER.id);
      expect(result.value.email).toBe(USER.email);
    }
  });

  it("wires logout through the container gateway", async () => {
    const container = await createAuthContainer();
    clients[0].auth.signOut.mockResolvedValue({ error: null });

    const result = await container.logoutUseCase.execute();

    expect(clients[0].auth.signOut).toHaveBeenCalledTimes(1);
    expect(isOk(result)).toBe(true);
  });

  it("wires current-session logout through the container gateway", async () => {
    const container = await createAuthContainer();
    clients[0].auth.signOut.mockResolvedValue({ error: null });

    const result = await container.logoutCurrentSessionUseCase.execute();

    expect(clients[0].auth.signOut).toHaveBeenCalledWith({ scope: "local" });
    expect(isOk(result)).toBe(true);
  });

  it("wires password reset request through the container gateway", async () => {
    const container = await createAuthContainer();
    clients[0].auth.resetPasswordForEmail.mockResolvedValue({
      data: {},
      error: null,
    });

    const result = await container.requestPasswordResetUseCase.execute({
      email: "person@example.com",
      redirectTo: "https://spendy.example/reset-password",
    });

    expect(clients[0].auth.resetPasswordForEmail).toHaveBeenCalledWith(
      "person@example.com",
      { redirectTo: "https://spendy.example/reset-password" },
    );
    expect(isOk(result)).toBe(true);
  });

  it("wires password update and other-session revocation through the container gateway", async () => {
    const container = await createAuthContainer();
    clients[0].auth.updateUser.mockResolvedValue({
      data: { user: USER },
      error: null,
    });
    clients[0].auth.signOut.mockResolvedValue({ error: null });

    const result = await container.updatePasswordUseCase.execute({
      password: "new-secret-password",
    });

    expect(clients[0].auth.updateUser).toHaveBeenCalledWith({
      password: "new-secret-password",
    });
    expect(clients[0].auth.signOut).toHaveBeenCalledWith({ scope: "others" });
    expect(isOk(result)).toBe(true);
  });

  it("wires shared observability into callback and login use cases", async () => {
    const container = await createAuthContainer();
    clients[0].auth.exchangeCodeForSession.mockResolvedValue({
      data: { user: null, session: null },
      error: new AuthApiError("Expired code", 400, "flow_state_expired"),
    });
    clients[0].auth.signInWithPassword.mockResolvedValue({
      data: { user: null, session: null },
      error: new AuthApiError("Invalid credentials", 400, "invalid_credentials"),
    });

    const callbackResult = await container.completeAuthCallbackUseCase.execute({
      code: "expired-code",
    });
    const loginResult = await container.loginWithPasswordUseCase.execute({
      email: USER.email,
      password: "wrong-password",
    });

    expect(isErr(callbackResult)).toBe(true);
    expect(isErr(loginResult)).toBe(true);
    expect(observabilityMock.error).toHaveBeenCalledWith(
      "Auth callback failed",
      expect.objectContaining({
        feature: "auth",
        operation: "complete_auth_callback",
        errorCode: "AUTHENTICATION_FAILED",
      }),
    );
    expect(observabilityMock.error).toHaveBeenCalledWith(
      "Password login failed",
      expect.objectContaining({
        feature: "auth",
        operation: "login_with_password",
        errorCode: "AUTHENTICATION_FAILED",
      }),
    );
  });

  it("keeps gateway failures scoped to their container", async () => {
    const first = await createAuthContainer();
    const second = await createAuthContainer();
    clients[0].auth.updateUser.mockResolvedValue({
      data: { user: null },
      error: { name: "AuthApiError", code: "same_password" },
    });
    clients[1].auth.updateUser.mockResolvedValue({
      data: { user: USER },
      error: null,
    });

    const firstResult = await first.updatePasswordUseCase.execute({
      password: "current-password",
    });
    const secondResult = await second.updatePasswordUseCase.execute({
      password: "new-secret-password",
    });

    expect(isErr(firstResult)).toBe(true);
    if (isErr(firstResult)) {
      expect(firstResult.error.code).toBe("SAME_PASSWORD");
    }
    expect(isOk(secondResult)).toBe(true);
    expect(clients[0].auth.updateUser).toHaveBeenCalledTimes(1);
    expect(clients[1].auth.updateUser).toHaveBeenCalledTimes(1);
  });
});
