import 'demo_models.dart';

abstract interface class DemoRepository {
  Future<DemoSnapshot> load();
}

class LoadDemoWorkspace {
  const LoadDemoWorkspace(this.repository);
  final DemoRepository repository;
  Future<DemoSnapshot> call() => repository.load();
}
