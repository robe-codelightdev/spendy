import { drizzle } from "drizzle-orm/pg-proxy";
import { describe, expect, it } from "vitest";

import { BaseCurrencyUnavailableError } from "@/features/auth/domain/base-currency-unavailable.error";
import { ProfileProvisioningError } from "@/features/auth/domain/profile-provisioning.error";
import { DrizzleProfileProvisioner } from "@/features/auth/infrastructure/drizzle-profile-provisioner";
import { isErr, isOk } from "@/shared/domain/result";
import type { Database } from "@/shared/infrastructure/db/client";
import * as schema from "@/shared/infrastructure/db/schema";

const USER_ID = "550e8400-e29b-41d4-a716-446655440000";
const CURRENCY_ID = "6f1b3c2a-1234-4abc-9def-0123456789ab";
const EMAIL = "person@example.com";

type RecordedQuery = {
  sql: string;
  params: unknown[];
  method: "all" | "execute";
};

type QueryHandler = (
  query: RecordedQuery,
) => unknown[][] | Promise<unknown[][]>;

function isProfileSelect({ sql }: RecordedQuery): boolean {
  return sql.startsWith("select") && sql.includes('from "profiles"');
}

function isCurrencySelect({ sql }: RecordedQuery): boolean {
  return sql.startsWith("select") && sql.includes('from "currencies"');
}

function isProfileInsert({ sql }: RecordedQuery): boolean {
  return sql.startsWith('insert into "profiles"');
}

function createTestDatabase(handler: QueryHandler) {
  const queries: RecordedQuery[] = [];
  const database = drizzle(
    async (sql, params, method) => {
      const query: RecordedQuery = {
        sql,
        params: params as unknown[],
        method,
      };
      queries.push(query);
      const rows = await handler(query);
      return { rows };
    },
    { schema },
  );

  return { db: database as unknown as Database, queries };
}

describe("DrizzleProfileProvisioner", () => {
  it("returns success without modifying an existing profile", async () => {
    const { db, queries } = createTestDatabase((query) => {
      if (isProfileSelect(query)) {
        return [[USER_ID]];
      }
      throw new Error(`Unexpected query: ${query.sql}`);
    });
    const provisioner = new DrizzleProfileProvisioner(db);

    const result = await provisioner.ensureInitialProfile({
      userId: USER_ID,
      email: EMAIL,
    });

    expect(isOk(result)).toBe(true);
    expect(queries).toHaveLength(1);
    expect(queries[0].sql).toContain('from "profiles"');
    expect(queries[0].params).toEqual([USER_ID, 1]);
  });

  it("preserves an existing profile even when UYU is unavailable", async () => {
    const { db, queries } = createTestDatabase((query) => {
      if (isProfileSelect(query)) {
        return [[USER_ID]];
      }
      if (isCurrencySelect(query)) {
        return [];
      }
      throw new Error(`Unexpected query: ${query.sql}`);
    });
    const provisioner = new DrizzleProfileProvisioner(db);

    const result = await provisioner.ensureInitialProfile({
      userId: USER_ID,
      email: EMAIL,
    });

    expect(isOk(result)).toBe(true);
    expect(queries).toHaveLength(1);
  });

  it("creates a new profile with default settings and audit actors", async () => {
    const { db, queries } = createTestDatabase((query) => {
      if (isProfileSelect(query)) {
        return [];
      }
      if (isCurrencySelect(query)) {
        return [[CURRENCY_ID]];
      }
      if (isProfileInsert(query)) {
        return [];
      }
      throw new Error(`Unexpected query: ${query.sql}`);
    });
    const provisioner = new DrizzleProfileProvisioner(db);

    const result = await provisioner.ensureInitialProfile({
      userId: USER_ID,
      email: EMAIL,
    });

    expect(isOk(result)).toBe(true);
    expect(queries).toHaveLength(3);

    const [profileLookup, currencyLookup, insert] = queries;
    expect(profileLookup.params).toEqual([USER_ID, 1]);
    expect(currencyLookup.sql).toContain('"currencies"."code" = $1');
    expect(currencyLookup.sql).toContain('"currencies"."deleted_at" is null');
    expect(currencyLookup.params).toEqual(["UYU", 1]);
    expect(insert.sql).toContain('insert into "profiles"');
    expect(insert.sql).toContain('on conflict ("id") do nothing');
    expect(insert.params).toEqual([
      USER_ID,
      EMAIL,
      null,
      null,
      "light",
      "es",
      "America/Montevideo",
      CURRENCY_ID,
      USER_ID,
      USER_ID,
    ]);
  });

  it("returns success when the insert conflicts with an existing profile", async () => {
    const { db } = createTestDatabase((query) => {
      if (isProfileSelect(query)) {
        return [];
      }
      if (isCurrencySelect(query)) {
        return [[CURRENCY_ID]];
      }
      if (isProfileInsert(query)) {
        return [];
      }
      throw new Error(`Unexpected query: ${query.sql}`);
    });
    const provisioner = new DrizzleProfileProvisioner(db);

    const result = await provisioner.ensureInitialProfile({
      userId: USER_ID,
      email: EMAIL,
    });

    expect(isOk(result)).toBe(true);
  });

  it("returns BaseCurrencyUnavailableError when active UYU is missing", async () => {
    const { db, queries } = createTestDatabase((query) => {
      if (isProfileSelect(query)) {
        return [];
      }
      if (isCurrencySelect(query)) {
        return [];
      }
      throw new Error(`Unexpected query: ${query.sql}`);
    });
    const provisioner = new DrizzleProfileProvisioner(db);

    const result = await provisioner.ensureInitialProfile({
      userId: USER_ID,
      email: EMAIL,
    });

    expect(isErr(result)).toBe(true);
    if (isErr(result)) {
      expect(result.error).toBeInstanceOf(BaseCurrencyUnavailableError);
      expect(result.error).toBeInstanceOf(ProfileProvisioningError);
      expect(result.error.code).toBe("BASE_CURRENCY_UNAVAILABLE");
    }
    expect(queries).toHaveLength(2);
    expect(queries.some((query) => isProfileInsert(query))).toBe(false);
  });

  it("filters soft-deleted UYU currencies out of the base currency lookup", async () => {
    const { db, queries } = createTestDatabase((query) => {
      if (isProfileSelect(query) || isCurrencySelect(query)) {
        return [];
      }
      throw new Error(`Unexpected query: ${query.sql}`);
    });
    const provisioner = new DrizzleProfileProvisioner(db);

    const result = await provisioner.ensureInitialProfile({
      userId: USER_ID,
      email: EMAIL,
    });

    expect(isErr(result)).toBe(true);
    if (isErr(result)) {
      expect(result.error).toBeInstanceOf(BaseCurrencyUnavailableError);
    }

    const currencyLookup = queries.find((query) => isCurrencySelect(query));
    expect(currencyLookup?.sql).toContain(
      '"currencies"."deleted_at" is null',
    );
  });

  it("returns ProfileProvisioningError when the database fails during insert", async () => {
    const { db } = createTestDatabase((query) => {
      if (isProfileSelect(query)) {
        return [];
      }
      if (isCurrencySelect(query)) {
        return [[CURRENCY_ID]];
      }
      if (isProfileInsert(query)) {
        throw new Error("connection terminated");
      }
      throw new Error(`Unexpected query: ${query.sql}`);
    });
    const provisioner = new DrizzleProfileProvisioner(db);

    const result = await provisioner.ensureInitialProfile({
      userId: USER_ID,
      email: EMAIL,
    });

    expect(isErr(result)).toBe(true);
    if (isErr(result)) {
      expect(result.error).toBeInstanceOf(ProfileProvisioningError);
      expect(result.error).not.toBeInstanceOf(BaseCurrencyUnavailableError);
      expect(result.error.code).toBe("PROFILE_PROVISIONING_FAILED");
      expect(result.error.message).toBe("Profile provisioning failed");
    }
  });
});
