import { beforeEach, describe, expect, it, vi } from "vitest";

const { getOptionalAuthenticatedUserMock, redirectMock } = vi.hoisted(() => ({
  getOptionalAuthenticatedUserMock: vi.fn(),
  redirectMock: vi.fn((path: string): never => {
    throw new Error(`NEXT_REDIRECT:${path}`);
  }),
}));

vi.mock("next/navigation", () => ({
  redirect: redirectMock,
}));

vi.mock("@/features/auth/presentation/require-authenticated-user", () => ({
  getOptionalAuthenticatedUser: getOptionalAuthenticatedUserMock,
}));

import { redirectAuthenticatedVisitor } from "@/features/auth/presentation/redirect-authenticated-visitor";

beforeEach(() => {
  getOptionalAuthenticatedUserMock.mockReset();
  redirectMock.mockClear();
});

describe("redirectAuthenticatedVisitor", () => {
  it("redirects a verified visitor to the dashboard", async () => {
    getOptionalAuthenticatedUserMock.mockResolvedValue({ id: "user-1" });

    await expect(redirectAuthenticatedVisitor()).rejects.toThrow(
      "NEXT_REDIRECT:/dashboard",
    );
    expect(redirectMock).toHaveBeenCalledWith("/dashboard");
  });

  it("lets anonymous visitors render public content", async () => {
    getOptionalAuthenticatedUserMock.mockResolvedValue(null);

    await expect(redirectAuthenticatedVisitor()).resolves.toBeUndefined();
    expect(redirectMock).not.toHaveBeenCalled();
  });

  it("fails open when the helper returns null after a lookup error", async () => {
    getOptionalAuthenticatedUserMock.mockResolvedValue(null);

    await expect(redirectAuthenticatedVisitor()).resolves.toBeUndefined();
    expect(redirectMock).not.toHaveBeenCalled();
  });
});
