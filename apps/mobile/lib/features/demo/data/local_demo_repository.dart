import 'dart:convert';

import '../domain/demo_models.dart';
import '../domain/demo_repository.dart';
import 'demo_seed.g.dart';
import 'demo_snapshot_mapper.dart';

/// Reads only generated fictional fixtures. No network client or API dependency.
class LocalDemoRepository implements DemoRepository {
  const LocalDemoRepository();
  @override
  Future<DemoSnapshot> load() async {
    await Future<void>.delayed(const Duration(milliseconds: 300));
    return decodeDemoSnapshot(jsonDecode(demoSeedJson) as Map<String, dynamic>);
  }
}
