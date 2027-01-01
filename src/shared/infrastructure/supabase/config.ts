export type SupabasePublicConfig = {
  url: string;
  publishableKey: string;
};

function assertValidSupabaseUrl(url: string): void {
  let parsedUrl: URL;

  try {
    parsedUrl = new URL(url);
  } catch {
    throw new Error(
      "NEXT_PUBLIC_SUPABASE_URL must be a valid URL (for example https://<project-ref>.supabase.co)",
    );
  }

  if (
    parsedUrl.pathname !== "/" ||
    parsedUrl.search.length > 0 ||
    parsedUrl.hash.length > 0
  ) {
    throw new Error(
      "NEXT_PUBLIC_SUPABASE_URL must be the Supabase project URL without a path (for example https://<project-ref>.supabase.co)",
    );
  }
}

export function getSupabasePublicConfig(): SupabasePublicConfig {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const publishableKey =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();
  const missingVariables: string[] = [];

  if (!url) {
    missingVariables.push("NEXT_PUBLIC_SUPABASE_URL");
  }

  if (!publishableKey) {
    missingVariables.push("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY");
  }

  if (!url || !publishableKey) {
    throw new Error(
      `Missing required Supabase environment variables: ${missingVariables.join(", ")}`,
    );
  }

  assertValidSupabaseUrl(url);

  return { url, publishableKey };
}
