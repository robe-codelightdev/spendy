import { describe, expect, it } from "vitest";

import { buildPasswordRecoveryRedirectUrl } from "@/features/auth/presentation/password-recovery-redirect";

describe("buildPasswordRecoveryRedirectUrl", () => {
  it("builds an absolute callback URL with the encoded reset target", () => {
    expect(buildPasswordRecoveryRedirectUrl("https://spendy.example")).toBe(
      "https://spendy.example/auth/callback?next=%2Fauth%2Freset-password",
    );
  });

  it("supports local development origins with ports", () => {
    expect(buildPasswordRecoveryRedirectUrl("http://localhost:3000")).toBe(
      "http://localhost:3000/auth/callback?next=%2Fauth%2Freset-password",
    );
  });
});
