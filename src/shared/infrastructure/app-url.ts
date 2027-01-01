function assertValidAppUrl(parsedUrl: URL): void {
  if (parsedUrl.protocol !== "http:" && parsedUrl.protocol !== "https:") {
    throw new Error(
      "APP_URL must be an absolute http(s) URL (for example http://localhost:3000)",
    );
  }

  if (parsedUrl.username || parsedUrl.password) {
    throw new Error(
      "APP_URL must not include credentials (for example http://localhost:3000)",
    );
  }

  if (
    parsedUrl.pathname !== "/" ||
    parsedUrl.search.length > 0 ||
    parsedUrl.hash.length > 0
  ) {
    throw new Error(
      "APP_URL must be an origin without a path, query, or hash (for example http://localhost:3000)",
    );
  }
}

export function getAppOrigin(): string {
  const appUrl = process.env.APP_URL?.trim();

  if (!appUrl) {
    throw new Error("Missing required environment variable: APP_URL");
  }

  let parsedUrl: URL;

  try {
    parsedUrl = new URL(appUrl);
  } catch {
    throw new Error(
      "APP_URL must be a valid absolute URL (for example http://localhost:3000)",
    );
  }

  assertValidAppUrl(parsedUrl);

  return parsedUrl.origin;
}
