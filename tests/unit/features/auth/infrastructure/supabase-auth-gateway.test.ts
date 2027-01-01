import {
  AuthApiError,
  AuthPKCECodeVerifierMissingError,
  AuthSessionMissingError,
  AuthWeakPasswordError,
  type SupabaseClient,
} from "@supabase/supabase-js";
import { describe, expect, it, vi } from "vitest";

import { AuthGatewayError } from "@/features/auth/domain/auth-gateway.error";
import { AuthenticationFailedError } from "@/features/auth/domain/authentication-failed.error";
import { ReauthenticationRequiredError } from "@/features/auth/domain/reauthentication-required.error";
import { SamePasswordError } from "@/features/auth/domain/same-password.error";
import { WeakPasswordError } from "@/features/auth/domain/weak-password.error";
import { SupabaseAuthGateway } from "@/features/auth/infrastructure/supabase-auth-gateway";
import { isErr, isOk } from "@/shared/domain/result";

const USER_ID = "550e8400-e29b-41d4-a716-446655440000";

function createUser(overrides: Record<string, unknown> = {}) {
  return {
    id: USER_ID,
    email: "person@example.com",
    app_metadata: {},
    user_metadata: {},
    aud: "authenticated",
    created_at: "2026-01-01T00:00:00.000Z",
    ...overrides,
  };
}

function createGateway() {
  const auth = {
    signInWithPassword: vi.fn(),
    resetPasswordForEmail: vi.fn(),
    updateUser: vi.fn(),
    signOut: vi.fn(),
    exchangeCodeForSession: vi.fn(),
    getUser: vi.fn(),
  };
  const client = { auth } as unknown as SupabaseClient;

  return {
    auth,
    gateway: new SupabaseAuthGateway(client),
  };
}

describe("SupabaseAuthGateway", () => {
  describe("signInWithPassword", () => {
    it("returns the authenticated user record on success", async () => {
      const { auth, gateway } = createGateway();
      auth.signInWithPassword.mockResolvedValue({
        data: { user: createUser(), session: {} },
        error: null,
      });

      const result = await gateway.signInWithPassword({
        email: "person@example.com",
        password: "secret-password",
      });

      expect(auth.signInWithPassword).toHaveBeenCalledWith({
        email: "person@example.com",
        password: "secret-password",
      });
      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value).toEqual({
          id: USER_ID,
          email: "person@example.com",
        });
      }
    });

    it("maps invalid credentials to an authentication failure", async () => {
      const { auth, gateway } = createGateway();
      auth.signInWithPassword.mockResolvedValue({
        data: { user: null, session: null },
        error: new AuthApiError("Invalid credentials", 400, "invalid_credentials"),
      });

      const result = await gateway.signInWithPassword({
        email: "person@example.com",
        password: "wrong-password",
      });

      expect(isErr(result)).toBe(true);
      if (isErr(result)) {
        expect(result.error).toBeInstanceOf(AuthenticationFailedError);
        expect(result.error.code).toBe("AUTHENTICATION_FAILED");
      }
    });

    it.each([
      ["email_not_confirmed", "Email not confirmed"],
      ["user_banned", "User is banned"],
    ])(
      "maps %s to an authentication failure",
      async (code, message) => {
        const { auth, gateway } = createGateway();
        auth.signInWithPassword.mockResolvedValue({
          data: { user: null, session: null },
          error: new AuthApiError(message, 400, code),
        });

        const result = await gateway.signInWithPassword({
          email: "person@example.com",
          password: "secret-password",
        });

        expect(isErr(result)).toBe(true);
        if (isErr(result)) {
          expect(result.error).toBeInstanceOf(AuthenticationFailedError);
          expect(result.error).not.toBeInstanceOf(AuthGatewayError);
          expect(result.error.code).toBe("AUTHENTICATION_FAILED");
        }
      },
    );

    it("maps provider failures to a gateway error", async () => {
      const { auth, gateway } = createGateway();
      auth.signInWithPassword.mockResolvedValue({
        data: { user: null, session: null },
        error: new AuthApiError("Service unavailable", 503, "unexpected_failure"),
      });

      const result = await gateway.signInWithPassword({
        email: "person@example.com",
        password: "secret-password",
      });

      expect(isErr(result)).toBe(true);
      if (isErr(result)) {
        expect(result.error).toBeInstanceOf(AuthGatewayError);
      }
    });

    it("maps missing provider emails to an empty string", async () => {
      const { auth, gateway } = createGateway();
      auth.signInWithPassword.mockResolvedValue({
        data: { user: createUser({ email: undefined }), session: {} },
        error: null,
      });

      const result = await gateway.signInWithPassword({
        email: "person@example.com",
        password: "secret-password",
      });

      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value).toEqual({ id: USER_ID, email: "" });
      }
    });

    it("maps unexpected thrown exceptions to a gateway error", async () => {
      const { auth, gateway } = createGateway();
      auth.signInWithPassword.mockRejectedValue(new Error("Network down"));

      const result = await gateway.signInWithPassword({
        email: "person@example.com",
        password: "secret-password",
      });

      expect(isErr(result)).toBe(true);
      if (isErr(result)) {
        expect(result.error).toBeInstanceOf(AuthGatewayError);
      }
    });
  });

  describe("sendPasswordResetEmail", () => {
    it("forwards the email and redirect target on success", async () => {
      const { auth, gateway } = createGateway();
      auth.resetPasswordForEmail.mockResolvedValue({ data: {}, error: null });

      const result = await gateway.sendPasswordResetEmail({
        email: "person@example.com",
        redirectTo: "https://spendy.example/reset-password",
      });

      expect(auth.resetPasswordForEmail).toHaveBeenCalledWith(
        "person@example.com",
        { redirectTo: "https://spendy.example/reset-password" },
      );
      expect(isOk(result)).toBe(true);
    });

    it("maps provider failures to a gateway error", async () => {
      const { auth, gateway } = createGateway();
      auth.resetPasswordForEmail.mockResolvedValue({
        data: null,
        error: new AuthApiError(
          "Email rate limit exceeded",
          429,
          "over_email_send_rate_limit",
        ),
      });

      const result = await gateway.sendPasswordResetEmail({
        email: "person@example.com",
        redirectTo: "https://spendy.example/reset-password",
      });

      expect(isErr(result)).toBe(true);
      if (isErr(result)) {
        expect(result.error).toBeInstanceOf(AuthGatewayError);
      }
    });

    it("maps unexpected thrown exceptions to a gateway error", async () => {
      const { auth, gateway } = createGateway();
      auth.resetPasswordForEmail.mockRejectedValue(new Error("Network down"));

      const result = await gateway.sendPasswordResetEmail({
        email: "person@example.com",
        redirectTo: "https://spendy.example/reset-password",
      });

      expect(isErr(result)).toBe(true);
      if (isErr(result)) {
        expect(result.error).toBeInstanceOf(AuthGatewayError);
      }
    });
  });

  describe("updatePassword", () => {
    it("updates the password on success", async () => {
      const { auth, gateway } = createGateway();
      auth.updateUser.mockResolvedValue({
        data: { user: createUser() },
        error: null,
      });

      const result = await gateway.updatePassword({
        password: "new-secret-password",
      });

      expect(auth.updateUser).toHaveBeenCalledWith({
        password: "new-secret-password",
      });
      expect(isOk(result)).toBe(true);
    });

    it("maps weak password failures to the weak-password error", async () => {
      const { auth, gateway } = createGateway();
      auth.updateUser.mockResolvedValue({
        data: { user: null },
        error: new AuthWeakPasswordError("Password is too weak", 400, ["length"]),
      });

      const result = await gateway.updatePassword({ password: "123" });

      expect(isErr(result)).toBe(true);
      if (isErr(result)) {
        expect(result.error).toBeInstanceOf(WeakPasswordError);
        expect(result.error).toBeInstanceOf(AuthenticationFailedError);
        expect(result.error.code).toBe("WEAK_PASSWORD");
      }
    });

    it("maps reused password failures to the same-password error", async () => {
      const { auth, gateway } = createGateway();
      auth.updateUser.mockResolvedValue({
        data: { user: null },
        error: new AuthApiError("Same password", 422, "same_password"),
      });

      const result = await gateway.updatePassword({
        password: "current-password",
      });

      expect(isErr(result)).toBe(true);
      if (isErr(result)) {
        expect(result.error).toBeInstanceOf(SamePasswordError);
        expect(result.error).toBeInstanceOf(AuthenticationFailedError);
        expect(result.error.code).toBe("SAME_PASSWORD");
      }
    });

    it.each(["reauthentication_needed", "reauthentication_not_valid"])(
      "maps a %s rejection to a reauthentication-required error",
      async (code) => {
        const { auth, gateway } = createGateway();
        auth.updateUser.mockResolvedValue({
          data: { user: null },
          error: new AuthApiError("Reauthentication required", 400, code),
        });

        const result = await gateway.updatePassword({
          password: "new-secret-password",
        });

        expect(isErr(result)).toBe(true);
        if (isErr(result)) {
          expect(result.error).toBeInstanceOf(ReauthenticationRequiredError);
          expect(result.error).toBeInstanceOf(AuthenticationFailedError);
          expect(result.error.code).toBe("REAUTHENTICATION_REQUIRED");
        }
      },
    );

    it("maps a missing session to an authentication failure", async () => {
      const { auth, gateway } = createGateway();
      auth.updateUser.mockResolvedValue({
        data: { user: null },
        error: new AuthSessionMissingError(),
      });

      const result = await gateway.updatePassword({
        password: "new-secret-password",
      });

      expect(isErr(result)).toBe(true);
      if (isErr(result)) {
        expect(result.error).toBeInstanceOf(AuthenticationFailedError);
        expect(result.error.code).toBe("AUTHENTICATION_FAILED");
      }
    });

    it.each(["refresh_token_not_found", "refresh_token_already_used"])(
      "maps a %s session refresh rejection to an authentication failure",
      async (code) => {
        const { auth, gateway } = createGateway();
        auth.updateUser.mockResolvedValue({
          data: { user: null },
          error: new AuthApiError("Session refresh rejected", 400, code),
        });

        const result = await gateway.updatePassword({
          password: "new-secret-password",
        });

        expect(isErr(result)).toBe(true);
        if (isErr(result)) {
          expect(result.error).toBeInstanceOf(AuthenticationFailedError);
          expect(result.error).not.toBeInstanceOf(AuthGatewayError);
          expect(result.error.code).toBe("AUTHENTICATION_FAILED");
        }
      },
    );

    it("maps provider failures to a gateway error", async () => {
      const { auth, gateway } = createGateway();
      auth.updateUser.mockResolvedValue({
        data: { user: null },
        error: new AuthApiError("Service unavailable", 503, "unexpected_failure"),
      });

      const result = await gateway.updatePassword({
        password: "new-secret-password",
      });

      expect(isErr(result)).toBe(true);
      if (isErr(result)) {
        expect(result.error).toBeInstanceOf(AuthGatewayError);
      }
    });

    it("maps unexpected thrown exceptions to a gateway error", async () => {
      const { auth, gateway } = createGateway();
      auth.updateUser.mockRejectedValue(new Error("Network down"));

      const result = await gateway.updatePassword({
        password: "new-secret-password",
      });

      expect(isErr(result)).toBe(true);
      if (isErr(result)) {
        expect(result.error).toBeInstanceOf(AuthGatewayError);
      }
    });
  });

  describe("signOut", () => {
    it("signs out on success", async () => {
      const { auth, gateway } = createGateway();
      auth.signOut.mockResolvedValue({ error: null });

      const result = await gateway.signOut();

      expect(auth.signOut).toHaveBeenCalledTimes(1);
      expect(isOk(result)).toBe(true);
    });

    it("maps provider failures to a gateway error", async () => {
      const { auth, gateway } = createGateway();
      auth.signOut.mockResolvedValue({
        error: new AuthApiError("Service unavailable", 503, "unexpected_failure"),
      });

      const result = await gateway.signOut();

      expect(isErr(result)).toBe(true);
      if (isErr(result)) {
        expect(result.error).toBeInstanceOf(AuthGatewayError);
      }
    });

    it("maps unexpected thrown exceptions to a gateway error", async () => {
      const { auth, gateway } = createGateway();
      auth.signOut.mockRejectedValue(new Error("Network down"));

      const result = await gateway.signOut();

      expect(isErr(result)).toBe(true);
      if (isErr(result)) {
        expect(result.error).toBeInstanceOf(AuthGatewayError);
      }
    });
  });

  describe("signOutCurrentSession", () => {
    it("signs out the current session locally", async () => {
      const { auth, gateway } = createGateway();
      auth.signOut.mockResolvedValue({ error: null });

      const result = await gateway.signOutCurrentSession();

      expect(auth.signOut).toHaveBeenCalledTimes(1);
      expect(auth.signOut).toHaveBeenCalledWith({ scope: "local" });
      expect(isOk(result)).toBe(true);
    });

    it("maps provider failures to a gateway error", async () => {
      const { auth, gateway } = createGateway();
      auth.signOut.mockResolvedValue({
        error: new AuthApiError("Service unavailable", 503, "unexpected_failure"),
      });

      const result = await gateway.signOutCurrentSession();

      expect(isErr(result)).toBe(true);
      if (isErr(result)) {
        expect(result.error).toBeInstanceOf(AuthGatewayError);
        expect(result.error.message).toBe(
          "Supabase current-session sign-out failed (name=AuthApiError; code=unexpected_failure; status=503; message=Service unavailable)",
        );
      }
    });

    it("maps unexpected thrown exceptions to a gateway error", async () => {
      const { auth, gateway } = createGateway();
      auth.signOut.mockRejectedValue(new Error("Network down"));

      const result = await gateway.signOutCurrentSession();

      expect(isErr(result)).toBe(true);
      if (isErr(result)) {
        expect(result.error).toBeInstanceOf(AuthGatewayError);
        expect(result.error.message).toBe(
          "Supabase current-session sign-out failed (name=Error; message=Network down)",
        );
      }
    });
  });

  describe("signOutOtherSessions", () => {
    it("signs out all other sessions while keeping the current one", async () => {
      const { auth, gateway } = createGateway();
      auth.signOut.mockResolvedValue({ error: null });

      const result = await gateway.signOutOtherSessions();

      expect(auth.signOut).toHaveBeenCalledTimes(1);
      expect(auth.signOut).toHaveBeenCalledWith({ scope: "others" });
      expect(isOk(result)).toBe(true);
    });

    it("maps provider failures to a gateway error", async () => {
      const { auth, gateway } = createGateway();
      auth.signOut.mockResolvedValue({
        error: new AuthApiError("Service unavailable", 503, "unexpected_failure"),
      });

      const result = await gateway.signOutOtherSessions();

      expect(isErr(result)).toBe(true);
      if (isErr(result)) {
        expect(result.error).toBeInstanceOf(AuthGatewayError);
        expect(result.error.message).toBe(
          "Supabase other-session sign-out failed (name=AuthApiError; code=unexpected_failure; status=503; message=Service unavailable)",
        );
      }
    });

    it("maps unexpected thrown exceptions to a gateway error", async () => {
      const { auth, gateway } = createGateway();
      auth.signOut.mockRejectedValue(new Error("Network down"));

      const result = await gateway.signOutOtherSessions();

      expect(isErr(result)).toBe(true);
      if (isErr(result)) {
        expect(result.error).toBeInstanceOf(AuthGatewayError);
        expect(result.error.message).toBe(
          "Supabase other-session sign-out failed (name=Error; message=Network down)",
        );
      }
    });
  });

  describe("exchangeCodeForSession", () => {
    it("returns the authenticated user record on success", async () => {
      const { auth, gateway } = createGateway();
      auth.exchangeCodeForSession.mockResolvedValue({
        data: { user: createUser(), session: {}, redirectType: null },
        error: null,
      });

      const result = await gateway.exchangeCodeForSession({ code: "auth-code" });

      expect(auth.exchangeCodeForSession).toHaveBeenCalledWith("auth-code");
      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value).toEqual({
          id: USER_ID,
          email: "person@example.com",
        });
      }
    });

    it("maps invalid or expired codes to an authentication failure", async () => {
      const { auth, gateway } = createGateway();
      auth.exchangeCodeForSession.mockResolvedValue({
        data: { user: null, session: null, redirectType: null },
        error: new AuthApiError("Flow state expired", 400, "flow_state_expired"),
      });

      const result = await gateway.exchangeCodeForSession({
        code: "expired-code",
      });

      expect(isErr(result)).toBe(true);
      if (isErr(result)) {
        expect(result.error).toBeInstanceOf(AuthenticationFailedError);
      }
    });

    it("maps a missing PKCE code verifier to an authentication failure", async () => {
      const { auth, gateway } = createGateway();
      auth.exchangeCodeForSession.mockResolvedValue({
        data: { user: null, session: null, redirectType: null },
        error: new AuthPKCECodeVerifierMissingError(),
      });

      const result = await gateway.exchangeCodeForSession({ code: "auth-code" });

      expect(isErr(result)).toBe(true);
      if (isErr(result)) {
        expect(result.error).toBeInstanceOf(AuthenticationFailedError);
      }
    });

    it("maps provider failures to a gateway error", async () => {
      const { auth, gateway } = createGateway();
      auth.exchangeCodeForSession.mockResolvedValue({
        data: { user: null, session: null, redirectType: null },
        error: new AuthApiError("Service unavailable", 503, "unexpected_failure"),
      });

      const result = await gateway.exchangeCodeForSession({ code: "auth-code" });

      expect(isErr(result)).toBe(true);
      if (isErr(result)) {
        expect(result.error).toBeInstanceOf(AuthGatewayError);
      }
    });

    it("maps unexpected thrown exceptions to a gateway error", async () => {
      const { auth, gateway } = createGateway();
      auth.exchangeCodeForSession.mockRejectedValue(new Error("Network down"));

      const result = await gateway.exchangeCodeForSession({ code: "auth-code" });

      expect(isErr(result)).toBe(true);
      if (isErr(result)) {
        expect(result.error).toBeInstanceOf(AuthGatewayError);
      }
    });
  });

  describe("getUser", () => {
    it("returns the authenticated user record when a session is active", async () => {
      const { auth, gateway } = createGateway();
      auth.getUser.mockResolvedValue({
        data: { user: createUser() },
        error: null,
      });

      const result = await gateway.getUser();

      expect(auth.getUser).toHaveBeenCalledTimes(1);
      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value).toEqual({
          id: USER_ID,
          email: "person@example.com",
        });
      }
    });

    it("returns a successful null when the session is missing", async () => {
      const { auth, gateway } = createGateway();
      auth.getUser.mockResolvedValue({
        data: { user: null },
        error: new AuthSessionMissingError(),
      });

      const result = await gateway.getUser();

      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value).toBeNull();
      }
    });

    it.each(["refresh_token_not_found", "refresh_token_already_used"])(
      "returns a successful null when session refresh fails with %s",
      async (code) => {
        const { auth, gateway } = createGateway();
        auth.getUser.mockResolvedValue({
          data: { user: null },
          error: new AuthApiError("Session refresh rejected", 400, code),
        });

        const result = await gateway.getUser();

        expect(isOk(result)).toBe(true);
        if (isOk(result)) {
          expect(result.value).toBeNull();
        }
      },
    );

    it("returns a successful null when no user is present", async () => {
      const { auth, gateway } = createGateway();
      auth.getUser.mockResolvedValue({
        data: { user: null },
        error: null,
      });

      const result = await gateway.getUser();

      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value).toBeNull();
      }
    });

    it("maps provider failures to a gateway error", async () => {
      const { auth, gateway } = createGateway();
      auth.getUser.mockResolvedValue({
        data: { user: null },
        error: new AuthApiError("Service unavailable", 503, "unexpected_failure"),
      });

      const result = await gateway.getUser();

      expect(isErr(result)).toBe(true);
      if (isErr(result)) {
        expect(result.error).toBeInstanceOf(AuthGatewayError);
      }
    });

    it("maps unexpected thrown exceptions to a gateway error", async () => {
      const { auth, gateway } = createGateway();
      auth.getUser.mockRejectedValue(new Error("Network down"));

      const result = await gateway.getUser();

      expect(isErr(result)).toBe(true);
      if (isErr(result)) {
        expect(result.error).toBeInstanceOf(AuthGatewayError);
      }
    });
  });
});
