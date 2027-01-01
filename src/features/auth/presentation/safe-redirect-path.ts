import { routes } from "@/shared/presentation/routes";

const DEFAULT_FALLBACK_PATH = routes.dashboard();
const PLACEHOLDER_ORIGIN = "https://spendy.invalid";
const AUTH_CALLBACK_PATH = routes.auth.callback();
const CONTROL_CHARACTER_PATTERN = /[\u0000-\u001f\u007f]/;
const ENCODED_BACKSLASH_PATTERN = /%5c/i;

function hasRepeatedSlashes(pathname: string): boolean {
  if (pathname.includes("//")) {
    return true;
  }

  try {
    return decodeURIComponent(pathname).includes("//");
  } catch {
    return true;
  }
}

function isAuthCallbackPath(pathname: string): boolean {
  const normalizedPath = pathname.toLowerCase();

  if (
    normalizedPath === AUTH_CALLBACK_PATH ||
    normalizedPath.startsWith(`${AUTH_CALLBACK_PATH}/`)
  ) {
    return true;
  }

  let decodedPath: string;
  try {
    decodedPath = decodeURIComponent(pathname);
  } catch {
    return true;
  }

  const normalizedDecodedPath = decodedPath.toLowerCase();
  return (
    normalizedDecodedPath === AUTH_CALLBACK_PATH ||
    normalizedDecodedPath.startsWith(`${AUTH_CALLBACK_PATH}/`)
  );
}

export function resolveSafeInternalPath(value: string | null): string | null {
  if (value === null || value.trim().length === 0) {
    return null;
  }

  if (
    !value.startsWith("/") ||
    value.startsWith("//") ||
    value.includes("\\") ||
    ENCODED_BACKSLASH_PATTERN.test(value) ||
    CONTROL_CHARACTER_PATTERN.test(value)
  ) {
    return null;
  }

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(value, PLACEHOLDER_ORIGIN);
  } catch {
    return null;
  }

  if (
    parsedUrl.origin !== PLACEHOLDER_ORIGIN ||
    !parsedUrl.pathname.startsWith("/") ||
    parsedUrl.pathname.startsWith("//")
  ) {
    return null;
  }

  if (
    hasRepeatedSlashes(parsedUrl.pathname) ||
    isAuthCallbackPath(parsedUrl.pathname)
  ) {
    return null;
  }

  return `${parsedUrl.pathname}${parsedUrl.search}${parsedUrl.hash}`;
}

export function resolveSafeRedirectPath(
  value: string | null,
  fallbackPath: string = DEFAULT_FALLBACK_PATH,
): string {
  return resolveSafeInternalPath(value) ?? fallbackPath;
}
