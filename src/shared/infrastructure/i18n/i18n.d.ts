import type { locales } from "./request";
import type auth from "./messages/en/auth.json";
import type common from "./messages/en/common.json";

declare module "next-intl" {
  interface AppConfig {
    Locale: (typeof locales)[number];
    Messages: {
      common: typeof common;
      auth: typeof auth;
    };
  }
}
