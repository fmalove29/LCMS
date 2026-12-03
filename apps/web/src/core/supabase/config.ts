export type SupabaseConfig = { url: string; publishableKey: string };
export function parseSupabaseConfig(
  url = "",
  publishableKey = "",
): SupabaseConfig | null {
  if (!url && !publishableKey) return null;
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    throw new Error(
      "Set a valid NEXT_PUBLIC_SUPABASE_URL and publishable key.",
    );
  }
  if (
    parsed.protocol !== "https:" ||
    parsed.username ||
    parsed.password ||
    parsed.search ||
    parsed.hash ||
    !["", "/"].includes(parsed.pathname)
  )
    throw new Error("Supabase URL must be an HTTPS origin.");
  if (
    !publishableKey.startsWith("sb_publishable_") ||
    publishableKey.length <= 15
  )
    throw new Error(
      "Use a Supabase publishable key, never a secret or service-role key.",
    );
  return { url: parsed.origin, publishableKey };
}
