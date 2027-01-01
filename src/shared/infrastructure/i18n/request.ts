import { getRequestConfig } from "next-intl/server";

export const locales = ["es", "en"] as const;

export type Locale = (typeof locales)[number];

export const defaultLocale: Locale = "es";

export default getRequestConfig(async () => {
  // Phase 0.7 uses the fixed default locale. Phase 2 will resolve this from the user profile.
  const locale: Locale = defaultLocale;

  return {
    locale,
    messages: {
      common: (await import(`./messages/${locale}/common.json`)).default,
      auth: (await import(`./messages/${locale}/auth.json`)).default,
    },
  };
});
