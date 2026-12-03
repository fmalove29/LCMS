import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lendflow_ui/app_ui.dart';

import 'demo_preferences.dart';
import 'router/demo_router.dart';

class LendFlowDemoApp extends ConsumerStatefulWidget {
  const LendFlowDemoApp({super.key, this.initialLocation = '/design-system'});
  final String initialLocation;
  @override
  ConsumerState<LendFlowDemoApp> createState() => _LendFlowDemoAppState();
}

class _LendFlowDemoAppState extends ConsumerState<LendFlowDemoApp> {
  late final router = createDemoRouter(
    ref,
    initialLocation: widget.initialLocation,
  );
  @override
  void dispose() {
    router.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => MaterialApp.router(
    title: 'LendFlow · Prototype',
    debugShowCheckedModeBanner: false,
    theme: AppTheme.light,
    darkTheme: AppTheme.dark,
    themeMode: ref.watch(demoPreferencesProvider).theme,
    routerConfig: router,
  );
}
