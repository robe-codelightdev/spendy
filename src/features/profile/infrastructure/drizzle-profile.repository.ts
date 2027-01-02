import { and, eq, isNull, sql } from "drizzle-orm";

import type { Observability } from "@/shared/application/ports/observability.port";
import { err, isErr, ok, type Result } from "@/shared/domain/result";
import type { Database } from "@/shared/infrastructure/db/client";
import { profiles } from "@/shared/infrastructure/db/schema";

import type {
  ProfileRepository,
  ProfileRepositoryError,
  UpdateProfileRecordInput,
} from "../application/ports/profile.repository.port";
import { Profile } from "../domain/profile.entity";
import { ProfilePersistenceError } from "../domain/profile-persistence.error";

const PROFILE_COLUMNS = {
  id: profiles.id,
  email: profiles.email,
  fullName: profiles.fullName,
  avatarUrl: profiles.avatarUrl,
  theme: profiles.theme,
  locale: profiles.locale,
  timezone: profiles.timezone,
  baseCurrencyId: profiles.baseCurrencyId,
};

const MAX_LOGGED_ERROR_MESSAGE_LENGTH = 500;
const REDACTED = "[redacted]";
const EMAIL_PATTERN = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
const URL_PATTERN = /https?:\/\/\S+/gi;

function sanitizeErrorMessage(
  message: string,
  sensitiveValues: readonly string[],
): string {
  let sanitized = message.replace(EMAIL_PATTERN, REDACTED).replace(URL_PATTERN, REDACTED);
  for (const value of sensitiveValues) {
    if (value.length > 0) {
      sanitized = sanitized.split(value).join(REDACTED);
    }
  }
  if (sanitized.length > MAX_LOGGED_ERROR_MESSAGE_LENGTH) {
    return `${sanitized.slice(0, MAX_LOGGED_ERROR_MESSAGE_LENGTH)}...`;
  }
  return sanitized;
}

function describeErrorDetails(
  error: unknown,
  sensitiveValues: readonly string[],
  prefix: string,
): Record<string, unknown> {
  if (error instanceof Error) {
    const context: Record<string, unknown> = {
      [`${prefix}Name`]: error.name,
      [`${prefix}Message`]: sanitizeErrorMessage(
        error.message,
        sensitiveValues,
      ),
    };
    const code = (error as Error & { code?: unknown }).code;
    if (typeof code === "string" || typeof code === "number") {
      context[`${prefix}Code`] = String(code);
    }
    const cause = (error as Error & { cause?: unknown }).cause;
    if (cause !== undefined && cause !== error) {
      Object.assign(
        context,
        describeErrorDetails(cause, sensitiveValues, "driverCause"),
      );
    }
    return context;
  }

  return {
    [`${prefix}Message`]: sanitizeErrorMessage(
      String(error),
      sensitiveValues,
    ),
  };
}

function describeError(
  error: unknown,
  sensitiveValues: readonly string[],
): Record<string, unknown> {
  return describeErrorDetails(error, sensitiveValues, "driverError");
}

export class DrizzleProfileRepository implements ProfileRepository {
  constructor(
    private readonly db: Database,
    private readonly observability: Observability,
  ) {}

  async findById(
    userId: string,
  ): Promise<Result<Profile | null, ProfileRepositoryError>> {
    try {
      const rows = await this.db
        .select(PROFILE_COLUMNS)
        .from(profiles)
        .where(and(eq(profiles.id, userId), isNull(profiles.deletedAt)))
        .limit(1);
      const row = rows[0];

      if (!row) {
        return ok(null);
      }

      const profileResult = Profile.create(row);
      if (isErr(profileResult)) {
        return err(profileResult.error);
      }

      return ok(profileResult.value);
    } catch (error) {
      const persistenceError = new ProfilePersistenceError();
      this.logFailure(
        "Profile read failed",
        "get_profile",
        userId,
        persistenceError,
        error,
        [userId],
      );
      return err(persistenceError);
    }
  }

  async update(
    input: UpdateProfileRecordInput,
  ): Promise<Result<Profile | null, ProfileRepositoryError>> {
    try {
      const rows = await this.db
        .update(profiles)
        .set({
          fullName: input.fullName,
          theme: input.theme,
          locale: input.locale,
          timezone: input.timezone,
          updatedAt: sql`now()`,
          updatedBy: input.updatedBy,
        })
        .where(and(eq(profiles.id, input.userId), isNull(profiles.deletedAt)))
        .returning(PROFILE_COLUMNS);
      const row = rows[0];

      if (!row) {
        return ok(null);
      }

      const profileResult = Profile.create(row);
      if (isErr(profileResult)) {
        return err(profileResult.error);
      }

      return ok(profileResult.value);
    } catch (error) {
      const persistenceError = new ProfilePersistenceError();
      this.logFailure(
        "Profile update failed",
        "update_profile",
        input.userId,
        persistenceError,
        error,
        [input.userId, input.fullName ?? "", input.timezone],
      );
      return err(persistenceError);
    }
  }

  private logFailure(
    message: string,
    operation: "get_profile" | "update_profile",
    userId: string,
    persistenceError: ProfilePersistenceError,
    cause: unknown,
    sensitiveValues: readonly string[],
  ): void {
    this.observability.error(message, {
      feature: "profile",
      operation,
      layer: "repository",
      userId,
      errorCode: persistenceError.code,
      errorName: persistenceError.name,
      errorMessage: persistenceError.message,
      ...describeError(cause, sensitiveValues),
    });
  }
}
