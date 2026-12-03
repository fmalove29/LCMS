import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { parseSupabaseConfig } from "./config";
let client: SupabaseClient | null = null;
/** Browser-only singleton. This static-export app has no server cookie session. */
export function getSupabaseClient(): SupabaseClient | null {
  if (typeof window === "undefined") return null;
  const config = parseSupabaseConfig(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  );
  if (!config) return null;
  client ??= createClient(config.url, config.publishableKey);
  return client;
}
