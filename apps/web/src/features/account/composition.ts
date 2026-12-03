import { getSupabaseClient } from "../../core/supabase/client";
import { SupabaseAccountRepository } from "./data/supabase-account-repository";
import type { AccountRepository } from "./domain/account-repository";
export function createAccountRepository(): AccountRepository | null {
  const client = getSupabaseClient();
  return client ? new SupabaseAccountRepository(client) : null;
}
