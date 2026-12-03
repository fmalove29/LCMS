import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../composition.dart';
import '../../domain/demo_models.dart';

final demoSnapshotProvider = FutureProvider<DemoSnapshot>(
  (ref) => ref.watch(loadDemoWorkspaceProvider)(),
);

enum DemoViewState { ready, loading, empty, error, offline, permission }

class DemoViewController extends Notifier<DemoViewState> {
  @override
  DemoViewState build() => DemoViewState.ready;
  void set(DemoViewState value) => state = value;
}

final demoViewProvider = NotifierProvider<DemoViewController, DemoViewState>(
  DemoViewController.new,
);

class DemoSession {
  const DemoSession({
    this.signedIn = false,
    this.requiresPasswordChange = false,
    this.customerId = 'CUS-0001',
  });
  final bool signedIn, requiresPasswordChange;
  final String customerId;
}

class DemoSessionController extends Notifier<DemoSession> {
  @override
  DemoSession build() => const DemoSession();
  void signIn({bool requiresPasswordChange = false}) => state = DemoSession(
    signedIn: true,
    requiresPasswordChange: requiresPasswordChange,
  );
  void completePasswordChange() =>
      state = DemoSession(signedIn: state.signedIn);
  void logout() => state = const DemoSession();
}

final demoSessionProvider =
    NotifierProvider<DemoSessionController, DemoSession>(
      DemoSessionController.new,
    );
