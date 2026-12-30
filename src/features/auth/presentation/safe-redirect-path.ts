const FALLBACK_PATH = "/";
const PLACEHOLDER_ORIGIN = "https://spendy.invalid";
const AUTH_CALLBACK_PATH = "/auth/callback";
const CONTROL_CHARACTER_PATTERN = /[\u0000-\u001f\u007f]/;
const ENCODED_BACKSLASH_PATTERN = /%5c/i;

function collapseRepeatedSlashes(path: string): string {
  return path.replace(/\/{2,}/g, "/");
}

function matchesAuthCallbackPath(pathname: string): boolean {
  const normalizedPath = collapseRepeatedSlashes(pathname.toLowerCase());

  return (
    normalizedPath === AUTH_CALLBACK_PATH ||
    normalizedPath.startsWith(`${AUTH_CALLBACK_PATH}/`)
  );
}

function isAuthCallbackPath(pathname: string): boolean {
  if (matchesAuthCallbackPath(pathname)) {
    return true;
  }

  let decodedPath: string;
  try {
    decodedPath = decodeURIComponent(pathname);
  } catch {
    return true;
  }

  return matchesAuthCallbackPath(decodedPath);
}

export function resolveSafeRedirectPath(value: string | null): string {
  if (value === null || value.trim().length === 0) {
    return FALLBACK_PATH;
  }

  if (
    !value.startsWith("/") ||
    value.startsWith("//") ||
    value.includes("\\") ||
    ENCODED_BACKSLASH_PATTERN.test(value) ||
    CONTROL_CHARACTER_PATTERN.test(value)
  ) {
    return FALLBACK_PATH;
  }

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(value, PLACEHOLDER_ORIGIN);
  } catch {
    return FALLBACK_PATH;
  }

  if (
    parsedUrl.origin !== PLACEHOLDER_ORIGIN ||
    !parsedUrl.pathname.startsWith("/") ||
    parsedUrl.pathname.startsWith("//")
  ) {
    return FALLBACK_PATH;
  }

  if (isAuthCallbackPath(parsedUrl.pathname)) {
    return FALLBACK_PATH;
  }

  return `${parsedUrl.pathname}${parsedUrl.search}${parsedUrl.hash}`;
}
