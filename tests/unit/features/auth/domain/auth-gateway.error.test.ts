import { describe, expect, it } from "vitest";

import { AuthGatewayError } from "@/features/auth/domain/auth-gateway.error";
import { DomainError } from "@/shared/domain/domain-error.error";

describe("AuthGatewayError", () => {
  it("creates a typed domain error with stable identity", () => {
    const error = new AuthGatewayError();

    expect(error).toBeInstanceOf(Error);
    expect(error).toBeInstanceOf(DomainError);
    expect(error).toBeInstanceOf(AuthGatewayError);
    expect(error.name).toBe("AuthGatewayError");
    expect(error.code).toBe("AUTH_GATEWAY_ERROR");
    expect(error.message).toBe("Authentication gateway error");
  });

  it("accepts a custom message", () => {
    const error = new AuthGatewayError("Supabase unavailable");

    expect(error.message).toBe("Supabase unavailable");
  });
});
