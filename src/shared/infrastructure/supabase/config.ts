export type SupabasePublicConfig = {
  url: string;
  publishableKey: string;
};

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

  return { url, publishableKey };
}
