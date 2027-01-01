type QueryParameters = Record<string, string | null | undefined>;

type LoginRouteParameters = {
  error?: string | null;
  next?: string | null;
};

type CallbackRouteParameters = {
  code?: string | null;
  next?: string | null;
};

function appendQueryParameters(
  path: string,
  parameters: QueryParameters,
): string {
  const searchParams = new URLSearchParams();

  for (const [key, value] of Object.entries(parameters)) {
    if (value === undefined || value === null || value.length === 0) {
      continue;
    }

    searchParams.set(key, value);
  }

  const query = searchParams.toString();
  return query.length > 0 ? `${path}?${query}` : path;
}

export function encodeRouteSegment(value: string): string {
  return encodeURIComponent(value);
}

export const routes = {
  home: () => "/",
  auth: {
    login: (parameters: LoginRouteParameters = {}) =>
      appendQueryParameters("/auth/login", parameters),
    recover: () => "/auth/recover",
    resetPassword: () => "/auth/reset-password",
    callback: (parameters: CallbackRouteParameters = {}) =>
      appendQueryParameters("/auth/callback", parameters),
  },
  dashboard: () => "/dashboard",
} as const;
