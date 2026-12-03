import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'data/local_demo_repository.dart';
import 'domain/demo_repository.dart';

final demoRepositoryProvider = Provider<DemoRepository>(
  (ref) => const LocalDemoRepository(),
);
final loadDemoWorkspaceProvider = Provider<LoadDemoWorkspace>(
  (ref) => LoadDemoWorkspace(ref.watch(demoRepositoryProvider)),
);
