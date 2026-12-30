const FALLBACK_PATH = "/";
const PLACEHOLDER_ORIGIN = "https://spendy.invalid";
const AUTH_CALLBACK_PATH = "/auth/callback";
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

  if (
    hasRepeatedSlashes(parsedUrl.pathname) ||
    isAuthCallbackPath(parsedUrl.pathname)
  ) {
    return FALLBACK_PATH;
  }

  return `${parsedUrl.pathname}${parsedUrl.search}${parsedUrl.hash}`;
}
