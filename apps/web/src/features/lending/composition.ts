import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "../../core/supabase/database.types";
import { getSupabaseClient } from "../../core/supabase/client";
import { SupabaseLendingRepository } from "./data/supabase-lending-repository";
export function createLendingRepository() {
  const client = getSupabaseClient();
  return client
    ? new SupabaseLendingRepository(client as SupabaseClient<Database>)
    : null;
}
