import { describe, expect, it } from "vitest";

import enAuth from "@/shared/infrastructure/i18n/messages/en/auth.json";
import esAuth from "@/shared/infrastructure/i18n/messages/es/auth.json";
import enCommon from "@/shared/infrastructure/i18n/messages/en/common.json";
import esCommon from "@/shared/infrastructure/i18n/messages/es/common.json";

function collectLeafEntries(
  value: unknown,
  prefix = "",
): Array<[string, string]> {
  if (typeof value === "string") {
    return [[prefix, value]];
  }

  if (typeof value !== "object" || value === null) {
    return [];
  }

  return Object.entries(value).flatMap(([key, nestedValue]) =>
    collectLeafEntries(
      nestedValue,
      prefix.length > 0 ? `${prefix}.${key}` : key,
    ),
  );
}

function assertCatalogParity(
  english: Record<string, unknown>,
  spanish: Record<string, unknown>,
): void {
  const englishEntries = new Map(collectLeafEntries(english));
  const spanishEntries = new Map(collectLeafEntries(spanish));

  expect([...englishEntries.keys()].sort()).toEqual(
    [...spanishEntries.keys()].sort(),
  );

  for (const messages of [englishEntries, spanishEntries]) {
    for (const [key, message] of messages) {
      expect(
        message.trim().length,
        `Expected non-empty message for ${key}`,
      ).toBeGreaterThan(0);
    }
  }
}

describe("i18n catalogs", () => {
  it("keeps en and es auth catalogs in parity", () => {
    assertCatalogParity(enAuth, esAuth);
  });

  it("keeps en and es common catalogs in parity", () => {
    assertCatalogParity(enCommon, esCommon);
  });
});
