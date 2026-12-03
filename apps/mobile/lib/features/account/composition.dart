import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../core/supabase/supabase_provider.dart';
import 'data/supabase_account_repository.dart';
import 'domain/account_repository.dart';

final accountRepositoryProvider = Provider<AccountRepository?>((ref) {
  final client = ref.watch(supabaseClientProvider);
  return client == null ? null : SupabaseAccountRepository(client);
});
