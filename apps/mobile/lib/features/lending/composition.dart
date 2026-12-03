import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../core/supabase/supabase_provider.dart';
import 'data/supabase_lending_repository.dart';
import 'domain/lending_repository.dart';

final lendingRepositoryProvider = Provider<LendingRepository?>((ref) {
  final client = ref.watch(supabaseClientProvider);
  return client == null ? null : SupabaseLendingRepository(client);
});
final loadLendingWorkspaceProvider = Provider<LoadLendingWorkspace?>((ref) {
  final repository = ref.watch(lendingRepositoryProvider);
  return repository == null ? null : LoadLendingWorkspace(repository);
});
