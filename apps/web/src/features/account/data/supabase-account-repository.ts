import type { SupabaseClient, User } from "@supabase/supabase-js";
import type {
  AccountRepository,
  AccountUser,
  ApplicationIdentity,
} from "../domain/account-repository";
const mapUser = (user: User | null): AccountUser | null =>
  user ? { id: user.id, email: user.email ?? "" } : null;
export class SupabaseAccountRepository implements AccountRepository {
  constructor(private readonly client: SupabaseClient) {}
  async identity(): Promise<ApplicationIdentity> {
    const { data, error } = await this.client
      .from("application_info")
      .select("name,version")
      .eq("id", 1)
      .single();
    if (
      error ||
      !data ||
      typeof data.name !== "string" ||
      typeof data.version !== "string"
    )
      throw new Error(
        "Unable to read application information from Supabase. Please retry.",
      );
    return { name: data.name, version: data.version };
  }
  async currentUser() {
    const {
      data: { session },
    } = await this.client.auth.getSession();
    if (!session) return null;
    const { data, error } = await this.client.auth.getUser();
    if (error)
      throw new Error("Unable to verify your session. Please sign in again.");
    return mapUser(data.user);
  }
  watchUser(callback: (user: AccountUser | null) => void) {
    const {
      data: { subscription },
    } = this.client.auth.onAuthStateChange((_event, session) =>
      callback(mapUser(session?.user ?? null)),
    );
    return () => subscription.unsubscribe();
  }
  async signIn(email: string, password: string) {
    const { error } = await this.client.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error)
      throw new Error(
        "Sign-in failed. Check your credentials and connection, then try again.",
      );
  }
  async signOut() {
    const { error } = await this.client.auth.signOut({ scope: "local" });
    if (error) throw new Error("Unable to sign out. Please retry.");
  }
}
