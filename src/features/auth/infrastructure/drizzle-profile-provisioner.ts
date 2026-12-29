import { and, eq, isNull } from "drizzle-orm";

import { err, ok, type Result } from "@/shared/domain/result";
import type { Database } from "@/shared/infrastructure/db/client";
import { currencies, profiles } from "@/shared/infrastructure/db/schema";

import type {
  EnsureInitialProfileInput,
  ProfileProvisioner,
} from "../application/ports/profile-provisioner.port";
import { BaseCurrencyUnavailableError } from "../domain/base-currency-unavailable.error";
import { ProfileProvisioningError } from "../domain/profile-provisioning.error";

const BASE_CURRENCY_CODE = "UYU";

export class DrizzleProfileProvisioner implements ProfileProvisioner {
  constructor(private readonly db: Database) {}

  async ensureInitialProfile({
    userId,
    email,
  }: EnsureInitialProfileInput): Promise<
    Result<void, ProfileProvisioningError>
  > {
    try {
      const existingProfiles = await this.db
        .select({ id: profiles.id })
        .from(profiles)
        .where(eq(profiles.id, userId))
        .limit(1);

      if (existingProfiles.length > 0) {
        return ok(undefined);
      }

      const baseCurrencies = await this.db
        .select({ id: currencies.id })
        .from(currencies)
        .where(
          and(
            eq(currencies.code, BASE_CURRENCY_CODE),
            isNull(currencies.deletedAt),
          ),
        )
        .limit(1);
      const baseCurrency = baseCurrencies[0];

      if (!baseCurrency) {
        return err(new BaseCurrencyUnavailableError());
      }

      await this.db
        .insert(profiles)
        .values({
          id: userId,
          email,
          fullName: null,
          avatarUrl: null,
          theme: "light",
          locale: "es",
          timezone: "America/Montevideo",
          baseCurrencyId: baseCurrency.id,
          createdBy: userId,
          updatedBy: userId,
        })
        .onConflictDoNothing({ target: profiles.id });

      return ok(undefined);
    } catch {
      return err(new ProfileProvisioningError());
    }
  }
}
