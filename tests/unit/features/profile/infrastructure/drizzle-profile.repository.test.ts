import { drizzle } from "drizzle-orm/pg-proxy";
import { describe, expect, it } from "vitest";

import { InvalidProfileTimezoneError } from "@/features/profile/domain/invalid-profile-timezone.error";
import { ProfilePersistenceError } from "@/features/profile/domain/profile-persistence.error";
import { DrizzleProfileRepository } from "@/features/profile/infrastructure/drizzle-profile.repository";
import { isErr, isOk } from "@/shared/domain/result";
import type { Database } from "@/shared/infrastructure/db/client";
import * as schema from "@/shared/infrastructure/db/schema";

import { FakeObservability } from "../application/fakes/fake-observability";

const USER_ID = "550e8400-e29b-41d4-a716-446655440000";
const CURRENCY_ID = "6f1b3c2a-1234-4abc-9def-0123456789ab";
const EMAIL = "distinctive.email@example.com";
const FULL_NAME = "Distinctive Full Name";
const AVATAR_URL = "https://example.com/distinctive-avatar.png";
const TIMEZONE = "Europe/London";

type RecordedQuery = {
  sql: string;
  params: unknown[];
  method: "all" | "execute";
};

type QueryHandler = (
  query: RecordedQuery,
) => unknown[][] | Promise<unknown[][]>;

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

function activeRow(overrides: Partial<Record<number, unknown>> = {}) {
  const row: unknown[] = [
    USER_ID,
    EMAIL,
    FULL_NAME,
    AVATAR_URL,
    "dark",
    "en",
    TIMEZONE,
    CURRENCY_ID,
  ];
  for (const [index, value] of Object.entries(overrides)) {
    row[Number(index)] = value;
  }
  return row;
}

function assertNoProfileFieldValuesLogged(context: unknown): void {
  const serialized = JSON.stringify(context);
  expect(serialized).not.toContain(EMAIL);
  expect(serialized).not.toContain(FULL_NAME);
  expect(serialized).not.toContain(AVATAR_URL);
  expect(serialized).not.toContain(TIMEZONE);
}

describe("DrizzleProfileRepository", () => {
  it("selects the active profile scoped by user id and maps the row", async () => {
    const { db, queries } = createTestDatabase((query) => {
      if (query.sql.startsWith("select")) {
        return [activeRow()];
      }
      throw new Error(`Unexpected query: ${query.sql}`);
    });
    const observability = new FakeObservability();
    const repository = new DrizzleProfileRepository(db, observability);

    const result = await repository.findById(USER_ID);

    expect(isOk(result)).toBe(true);
    if (isOk(result)) {
      expect(result.value?.id).toBe(USER_ID);
      expect(result.value?.email).toBe(EMAIL);
      expect(result.value?.fullName).toBe(FULL_NAME);
      expect(result.value?.avatarUrl).toBe(AVATAR_URL);
      expect(result.value?.theme).toBe("dark");
      expect(result.value?.locale).toBe("en");
      expect(result.value?.timezone).toBe(TIMEZONE);
      expect(result.value?.baseCurrencyId).toBe(CURRENCY_ID);
    }
    expect(queries).toHaveLength(1);
    expect(queries[0].sql).toContain('from "profiles"');
    expect(queries[0].sql).toContain('"profiles"."id" = $1');
    expect(queries[0].sql).toContain('"profiles"."deleted_at" is null');
    expect(queries[0].sql).toContain("limit $2");
    expect(queries[0].params).toEqual([USER_ID, 1]);
    expect(observability.warnCalls).toHaveLength(0);
    expect(observability.errorCalls).toHaveLength(0);
  });

  it("returns null when no active profile matches", async () => {
    const { db } = createTestDatabase((query) => {
      if (query.sql.startsWith("select")) {
        return [];
      }
      throw new Error(`Unexpected query: ${query.sql}`);
    });
    const observability = new FakeObservability();
    const repository = new DrizzleProfileRepository(db, observability);

    const result = await repository.findById(USER_ID);

    expect(isOk(result)).toBe(true);
    if (isOk(result)) {
      expect(result.value).toBeNull();
    }
    expect(observability.errorCalls).toHaveLength(0);
  });

  it("returns the domain validation error for invalid persisted profile data", async () => {
    const { db } = createTestDatabase((query) => {
      if (query.sql.startsWith("select")) {
        return [activeRow({ 6: "UTC" })];
      }
      throw new Error(`Unexpected query: ${query.sql}`);
    });
    const observability = new FakeObservability();
    const repository = new DrizzleProfileRepository(db, observability);

    const result = await repository.findById(USER_ID);

    expect(isErr(result)).toBe(true);
    if (isErr(result)) {
      expect(result.error).toBeInstanceOf(InvalidProfileTimezoneError);
      expect(result.error.code).toBe("INVALID_PROFILE_TIMEZONE");
    }
    expect(observability.errorCalls).toHaveLength(0);
  });

  it("catches database read failures, logs sanitized details, and returns generic persistence error", async () => {
    const driverError = Object.assign(new Error("connection terminated"), {
      code: "57P01",
    });
    const { db } = createTestDatabase((query) => {
      if (query.sql.startsWith("select")) {
        throw driverError;
      }
      throw new Error(`Unexpected query: ${query.sql}`);
    });
    const observability = new FakeObservability();
    const repository = new DrizzleProfileRepository(db, observability);

    const result = await repository.findById(USER_ID);

    expect(isErr(result)).toBe(true);
    if (isErr(result)) {
      expect(result.error).toBeInstanceOf(ProfilePersistenceError);
      expect(result.error.code).toBe("PROFILE_PERSISTENCE_FAILED");
      expect(result.error.message).toBe("Profile persistence failed");
    }
    expect(observability.errorCalls).toHaveLength(1);
    expect(observability.errorCalls[0]).toEqual({
      message: "Profile read failed",
      context: expect.objectContaining({
        feature: "profile",
        operation: "get_profile",
        layer: "repository",
        userId: USER_ID,
        errorCode: "PROFILE_PERSISTENCE_FAILED",
        errorName: "ProfilePersistenceError",
        errorMessage: "Profile persistence failed",
        driverCauseName: "Error",
        driverCauseMessage: "connection terminated",
        driverCauseCode: "57P01",
      }),
    });
    assertNoProfileFieldValuesLogged(observability.errorCalls[0].context);
  });

  it("updates editable columns with database timestamp and acting user, returning the persisted row", async () => {
    const { db, queries } = createTestDatabase((query) => {
      if (query.sql.startsWith("update")) {
        return [
          activeRow({
            2: "Updated Name",
            4: "light",
            5: "es",
            6: "America/Montevideo",
          }),
        ];
      }
      throw new Error(`Unexpected query: ${query.sql}`);
    });
    const observability = new FakeObservability();
    const repository = new DrizzleProfileRepository(db, observability);

    const result = await repository.update({
      userId: USER_ID,
      fullName: "Updated Name",
      theme: "light",
      locale: "es",
      timezone: "America/Montevideo",
      updatedBy: USER_ID,
    });

    expect(isOk(result)).toBe(true);
    if (isOk(result)) {
      expect(result.value?.fullName).toBe("Updated Name");
      expect(result.value?.theme).toBe("light");
      expect(result.value?.locale).toBe("es");
      expect(result.value?.timezone).toBe("America/Montevideo");
      expect(result.value?.email).toBe(EMAIL);
      expect(result.value?.avatarUrl).toBe(AVATAR_URL);
      expect(result.value?.baseCurrencyId).toBe(CURRENCY_ID);
    }

    expect(queries).toHaveLength(1);
    const updateQuery = queries[0];
    expect(updateQuery.sql).toContain('update "profiles" set');
    expect(updateQuery.sql).toContain('"updated_at" = now()');
    expect(updateQuery.sql).toContain('"updated_by" = $5');
    expect(updateQuery.sql).toContain('"profiles"."id" = $6');
    expect(updateQuery.sql).toContain('"profiles"."deleted_at" is null');
    expect(updateQuery.sql).toContain("returning");
    const setClause = updateQuery.sql.slice(0, updateQuery.sql.indexOf(" where "));
    expect(setClause).not.toContain('"email"');
    expect(setClause).not.toContain('"avatar_url"');
    expect(setClause).not.toContain('"base_currency_id"');
    expect(updateQuery.params).toEqual([
      "Updated Name",
      "light",
      "es",
      "America/Montevideo",
      USER_ID,
      USER_ID,
    ]);
    expect(observability.errorCalls).toHaveLength(0);
  });

  it("returns null when the update targets no active profile", async () => {
    const { db, queries } = createTestDatabase((query) => {
      if (query.sql.startsWith("update")) {
        return [];
      }
      throw new Error(`Unexpected query: ${query.sql}`);
    });
    const observability = new FakeObservability();
    const repository = new DrizzleProfileRepository(db, observability);

    const result = await repository.update({
      userId: USER_ID,
      fullName: null,
      theme: "light",
      locale: "es",
      timezone: "America/Montevideo",
      updatedBy: USER_ID,
    });

    expect(isOk(result)).toBe(true);
    if (isOk(result)) {
      expect(result.value).toBeNull();
    }
    expect(queries[0].params).toEqual([
      null,
      "light",
      "es",
      "America/Montevideo",
      USER_ID,
      USER_ID,
    ]);
    expect(queries[0].sql).toContain('"profiles"."deleted_at" is null');
  });

  it("catches database update failures, redacts profile values from logged details, and returns generic persistence error", async () => {
    const { db } = createTestDatabase((query) => {
      if (query.sql.startsWith("update")) {
        throw new Error(
          `update failed for ${FULL_NAME} in ${TIMEZONE} with ${EMAIL} and ${AVATAR_URL}`,
        );
      }
      throw new Error(`Unexpected query: ${query.sql}`);
    });
    const observability = new FakeObservability();
    const repository = new DrizzleProfileRepository(db, observability);

    const result = await repository.update({
      userId: USER_ID,
      fullName: FULL_NAME,
      theme: "dark",
      locale: "en",
      timezone: TIMEZONE,
      updatedBy: USER_ID,
    });

    expect(isErr(result)).toBe(true);
    if (isErr(result)) {
      expect(result.error).toBeInstanceOf(ProfilePersistenceError);
    }
    expect(observability.errorCalls).toHaveLength(1);
    const context = observability.errorCalls[0].context;
    expect(context).toEqual(
      expect.objectContaining({
        feature: "profile",
        operation: "update_profile",
        layer: "repository",
        userId: USER_ID,
        errorCode: "PROFILE_PERSISTENCE_FAILED",
      }),
    );
    expect(JSON.stringify(context)).toContain("[redacted]");
    assertNoProfileFieldValuesLogged(context);
  });
});
