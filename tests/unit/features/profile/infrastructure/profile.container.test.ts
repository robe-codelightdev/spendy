import { beforeEach, describe, expect, it, vi } from "vitest";

const { dbMock, dbSelectMock, dbUpdateMock, observabilityMock } = vi.hoisted(
  () => {
    const dbSelectMock = vi.fn();
    const dbUpdateMock = vi.fn();
    const dbMock = {
      select: dbSelectMock,
      update: dbUpdateMock,
    };
    const observabilityMock = {
      info: vi.fn(),
      warn: vi.fn(),
      error: vi.fn(),
    };

    return { dbMock, dbSelectMock, dbUpdateMock, observabilityMock };
  },
);

vi.mock("@/shared/infrastructure/db/client", () => ({
  db: dbMock,
}));

vi.mock("@/shared/infrastructure/observability/default-observability", () => ({
  observability: observabilityMock,
}));

import { createProfileContainer } from "@/features/profile/infrastructure/profile.container";
import { isOk } from "@/shared/domain/result";

const USER_ID = "550e8400-e29b-41d4-a716-446655440000";
const CURRENCY_ID = "6f1b3c2a-1234-4abc-9def-0123456789ab";
const PROFILE_ROW = {
  id: USER_ID,
  email: "person@example.com",
  fullName: "Jane Doe",
  avatarUrl: "https://example.com/avatar.png",
  theme: "dark",
  locale: "en",
  timezone: "Europe/London",
  baseCurrencyId: CURRENCY_ID,
};

function mockProfileSelect(row: Record<string, unknown> | null) {
  const limit = vi.fn().mockResolvedValue(row ? [row] : []);
  const where = vi.fn(() => ({ limit }));
  const from = vi.fn(() => ({ where }));
  dbSelectMock.mockReturnValue({ from });
  return { from, limit, where };
}

function mockProfileUpdate(row: Record<string, unknown> | null) {
  const returning = vi.fn().mockResolvedValue(row ? [row] : []);
  const where = vi.fn(() => ({ returning }));
  const set = vi.fn(() => ({ where }));
  dbUpdateMock.mockReturnValue({ set });
  return { returning, set, where };
}

beforeEach(() => {
  dbSelectMock.mockReset();
  dbUpdateMock.mockReset();
  observabilityMock.info.mockReset();
  observabilityMock.warn.mockReset();
  observabilityMock.error.mockReset();
});

describe("createProfileContainer", () => {
  it("synchronously exposes the profile get and update use cases", () => {
    const container = createProfileContainer();

    expect(container).not.toBeInstanceOf(Promise);
    expect(Object.keys(container).sort()).toEqual([
      "getProfileUseCase",
      "updateProfileUseCase",
    ]);
  });

  it("wires profile reads through the Drizzle repository using the supplied user id", async () => {
    mockProfileSelect(PROFILE_ROW);
    const container = createProfileContainer();

    const result = await container.getProfileUseCase.execute({
      userId: USER_ID,
    });

    expect(isOk(result)).toBe(true);
    if (isOk(result)) {
      expect(result.value.id).toBe(USER_ID);
      expect(result.value.email).toBe(PROFILE_ROW.email);
      expect(result.value.timezone).toBe(PROFILE_ROW.timezone);
    }
    expect(dbSelectMock).toHaveBeenCalledTimes(1);
    expect(observabilityMock.warn).not.toHaveBeenCalled();
    expect(observabilityMock.error).not.toHaveBeenCalled();
  });

  it("wires profile updates through the Drizzle repository without reading auth sessions", async () => {
    mockProfileSelect(PROFILE_ROW);
    mockProfileUpdate({
      ...PROFILE_ROW,
      fullName: "Updated Name",
      theme: "light",
    });
    const container = createProfileContainer();

    const result = await container.updateProfileUseCase.execute({
      userId: USER_ID,
      fullName: "Updated Name",
      theme: "light",
    });

    expect(isOk(result)).toBe(true);
    if (isOk(result)) {
      expect(result.value.fullName).toBe("Updated Name");
      expect(result.value.theme).toBe("light");
    }
    expect(dbSelectMock).toHaveBeenCalledTimes(1);
    expect(dbUpdateMock).toHaveBeenCalledTimes(1);
    expect(observabilityMock.error).not.toHaveBeenCalled();
  });
});
