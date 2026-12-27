import { describe, expect, it } from "vitest";
import type { FeatureFlagKey } from "@/shared/application/ports/feature-flag-key";
import { EnvFeatureFlags } from "@/shared/infrastructure/feature-flags/env-feature-flags";

const SLICE_FLAGS: readonly FeatureFlagKey[] = [
  "budgets",
  "expenses",
  "catalogs",
  "profile",
];

describe("EnvFeatureFlags", () => {
  it.each(SLICE_FLAGS)("enables the %s slice flag by default", (flag) => {
    const flags = new EnvFeatureFlags({});

    expect(flags.isEnabled(flag)).toBe(true);
  });

  it("disables the multi_currency_snapshot flag by default", () => {
    const flags = new EnvFeatureFlags({});

    expect(flags.isEnabled("multi_currency_snapshot")).toBe(false);
  });

  it("overrides defaults with valid environment values", () => {
    const flags = new EnvFeatureFlags({
      FEATURE_FLAG_BUDGETS: "false",
      FEATURE_FLAG_EXPENSES: "false",
      FEATURE_FLAG_CATALOGS: "false",
      FEATURE_FLAG_PROFILE: "false",
      FEATURE_FLAG_MULTI_CURRENCY_SNAPSHOT: "true",
    });

    for (const flag of SLICE_FLAGS) {
      expect(flags.isEnabled(flag)).toBe(false);
    }
    expect(flags.isEnabled("multi_currency_snapshot")).toBe(true);
  });

  it.each(["TRUE", "1", "yes", "", " true "])(
    "falls back to defaults for invalid value %j",
    (value) => {
      const flags = new EnvFeatureFlags({
        FEATURE_FLAG_BUDGETS: value,
        FEATURE_FLAG_MULTI_CURRENCY_SNAPSHOT: value,
      });

      expect(flags.isEnabled("budgets")).toBe(true);
      expect(flags.isEnabled("multi_currency_snapshot")).toBe(false);
    },
  );
});
