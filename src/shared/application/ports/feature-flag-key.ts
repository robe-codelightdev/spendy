export const FEATURE_FLAG_KEYS = [
  "budgets",
  "expenses",
  "catalogs",
  "profile",
  "multi_currency_snapshot",
] as const;

export type FeatureFlagKey = (typeof FEATURE_FLAG_KEYS)[number];
