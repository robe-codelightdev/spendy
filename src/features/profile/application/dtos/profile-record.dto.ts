import type {
  Profile,
  ProfileLocale,
  ProfileTheme,
} from "../../domain/profile.entity";

export type ProfileRecord = {
  id: string;
  email: string;
  fullName: string | null;
  avatarUrl: string | null;
  theme: ProfileTheme;
  locale: ProfileLocale;
  timezone: string;
  baseCurrencyId: string;
};

export function toProfileRecord(profile: Profile): ProfileRecord {
  return {
    id: profile.id,
    email: profile.email,
    fullName: profile.fullName,
    avatarUrl: profile.avatarUrl,
    theme: profile.theme,
    locale: profile.locale,
    timezone: profile.timezone,
    baseCurrencyId: profile.baseCurrencyId,
  };
}
