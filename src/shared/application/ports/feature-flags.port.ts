import type { FeatureFlagKey } from "./feature-flag-key";

export interface FeatureFlags {
  isEnabled(flag: FeatureFlagKey): boolean;
}
