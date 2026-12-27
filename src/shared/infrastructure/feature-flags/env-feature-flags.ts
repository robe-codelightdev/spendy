import type { FeatureFlagKey } from "../../application/ports/feature-flag-key";
import type { FeatureFlags } from "../../application/ports/feature-flags.port";

type Environment = Readonly<Record<string, string | undefined>>;

const DEFAULT_FEATURE_FLAGS: Readonly<Record<FeatureFlagKey, boolean>> = {
  budgets: true,
  expenses: true,
  catalogs: true,
  profile: true,
  multi_currency_snapshot: false,
};

export class EnvFeatureFlags implements FeatureFlags {
  constructor(private readonly env: Environment = process.env) {}

  isEnabled(flag: FeatureFlagKey): boolean {
    const value = this.env[`FEATURE_FLAG_${flag.toUpperCase()}`];

    if (value === "true") {
      return true;
    }

    if (value === "false") {
      return false;
    }

    return DEFAULT_FEATURE_FLAGS[flag];
  }
}
