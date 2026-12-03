import 'package:supabase_flutter/supabase_flutter.dart';
import '../domain/account_repository.dart';

class SupabaseAccountRepository implements AccountRepository {
  const SupabaseAccountRepository(this.client);
  final SupabaseClient client;
  AccountUser? mapUser(User? user) =>
      user == null ? null : AccountUser(user.id, user.email ?? '');
  @override
  Future<ApplicationIdentity> loadIdentity() async {
    try {
      final row = await client
          .from('application_info')
          .select('name,version')
          .eq('id', 1)
          .single();
      if (row['name'] is! String || row['version'] is! String) {
        throw const FormatException();
      }
      return ApplicationIdentity(
        row['name'] as String,
        row['version'] as String,
      );
    } catch (_) {
      throw const AccountFailure(
        'Unable to read application information from Supabase. Please retry.',
      );
    }
  }

  @override
  Future<AccountUser?> currentUser() async {
    if (client.auth.currentSession == null) return null;
    try {
      return mapUser((await client.auth.getUser()).user);
    } catch (_) {
      throw const AccountFailure(
        'Unable to verify your session. Please sign in again.',
      );
    }
  }

  @override
  Stream<AccountUser?> watchUser() => client.auth.onAuthStateChange.map(
    (state) => mapUser(state.session?.user),
  );
  @override
  Future<void> signIn(String email, String password) async {
    try {
      await client.auth.signInWithPassword(
        email: email.trim(),
        password: password,
      );
    } catch (_) {
      throw const AccountFailure(
        'Sign-in failed. Check your credentials and connection, then try again.',
      );
    }
  }

  @override
  Future<void> signOut() async {
    try {
      await client.auth.signOut(scope: SignOutScope.local);
    } catch (_) {
      throw const AccountFailure('Unable to sign out. Please retry.');
    }
  }
}
