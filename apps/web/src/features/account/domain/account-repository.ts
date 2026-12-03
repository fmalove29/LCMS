export type AccountUser = { id: string; email: string };
export type ApplicationIdentity = { name: string; version: string };
export interface AccountRepository {
  identity(): Promise<ApplicationIdentity>;
  currentUser(): Promise<AccountUser | null>;
  watchUser(callback: (user: AccountUser | null) => void): () => void;
  signIn(email: string, password: string): Promise<void>;
  signOut(): Promise<void>;
}
