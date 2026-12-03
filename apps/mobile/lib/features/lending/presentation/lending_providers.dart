import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../composition.dart';
import '../domain/lending_repository.dart';

final lendingWorkspaceProvider = FutureProvider<LendingWorkspace>((ref) async {
  final load = ref.watch(loadLendingWorkspaceProvider);
  if (load == null) {
    throw const LendingFailure('Supabase configuration is required.');
  }
  return load();
});

class LendingSelection extends Notifier<String?> {
  @override
  String? build() => null;
  void select(String? id) => state = id;
}

final lendingSelectionProvider = NotifierProvider<LendingSelection, String?>(
  LendingSelection.new,
);
