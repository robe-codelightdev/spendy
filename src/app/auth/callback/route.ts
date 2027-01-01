import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

import {
  resolveAuthCallbackErrorCode,
  type AuthCallbackErrorCode,
} from "@/features/auth/presentation/auth-callback-error-code";
import { resolveSafeRedirectPath } from "@/features/auth/presentation/safe-redirect-path";
import { createAuthContainer } from "@/features/auth/infrastructure/auth.container";
import { isErr } from "@/shared/domain/result";
import { observability } from "@/shared/infrastructure/observability/default-observability";
import { runWithRequestContext } from "@/shared/infrastructure/observability/request-context";
import { REQUEST_ID_HEADER, resolveRequestId } from "@/shared/infrastructure/request-id";
import { routes } from "@/shared/presentation/routes";

const PROVIDER_ERROR_CODE_PATTERN = /^[a-z0-9_]{1,64}$/;

function redirectToPath(request: NextRequest, path: string): NextResponse {
  return NextResponse.redirect(new URL(path, request.url));
}

function buildLoginErrorPath(code: AuthCallbackErrorCode): string {
  return routes.auth.login({ error: code });
}

function sanitizeProviderErrorCode(value: string | null): string | undefined {
  if (!value || !PROVIDER_ERROR_CODE_PATTERN.test(value)) {
    return undefined;
  }

  return value;
}

function logRouteFailure(context: Record<string, unknown>): void {
  observability.error("Auth callback failed", {
    feature: "auth",
    operation: "auth_callback_route",
    ...context,
  });
}

export async function GET(request: NextRequest): Promise<NextResponse> {
  const requestId = resolveRequestId(request.headers.get(REQUEST_ID_HEADER));

  return runWithRequestContext(requestId, () => handleGet(request));
}

async function handleGet(request: NextRequest): Promise<NextResponse> {
  const code = request.nextUrl.searchParams.get("code")?.trim() ?? "";
  const nextPath = resolveSafeRedirectPath(request.nextUrl.searchParams.get("next"));
  const providerError = request.nextUrl.searchParams.get("error");
  const providerErrorCodeParam = request.nextUrl.searchParams.get("error_code");

  try {
    if (!code) {
      if (providerError || providerErrorCodeParam) {
        const providerErrorCode = sanitizeProviderErrorCode(providerErrorCodeParam);
        logRouteFailure({
          reason: "provider_error",
          ...(providerErrorCode ? { providerErrorCode } : {}),
        });
        return redirectToPath(
          request,
          buildLoginErrorPath("invalid_or_expired_link"),
        );
      }

      logRouteFailure({ reason: "missing_code" });
      return redirectToPath(request, buildLoginErrorPath("missing_code"));
    }

    const container = await createAuthContainer();
    const result = await container.completeAuthCallbackUseCase.execute({ code });

    if (isErr(result)) {
      return redirectToPath(
        request,
        buildLoginErrorPath(resolveAuthCallbackErrorCode(result.error)),
      );
    }

    return redirectToPath(request, nextPath);
  } catch (error) {
    logRouteFailure({
      reason: "unexpected_error",
      errorName: error instanceof Error ? error.name : "UnknownError",
      errorMessage:
        error instanceof Error ? error.message : "Unexpected auth callback failure",
    });
    return redirectToPath(request, buildLoginErrorPath("unexpected_error"));
  }
}
