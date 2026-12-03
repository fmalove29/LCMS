import 'dart:async';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:lendflow_ui/app_ui.dart';
import 'package:supabase_flutter/supabase_flutter.dart';
import '../core/supabase/supabase_provider.dart';
import '../features/account/presentation/account_page.dart';
import '../features/demo/presentation/pages/studio_page.dart';
import '../features/lending/presentation/lending_page.dart';
import '../features/lending/presentation/plans_page.dart';
import '../features/lending/presentation/lending_providers.dart';
import 'demo_preferences.dart';

class LendFlowLiveApp extends ConsumerStatefulWidget {
  const LendFlowLiveApp({super.key, this.initialLocation = '/account'});
  final String initialLocation;
  @override
  ConsumerState<LendFlowLiveApp> createState() => _LendFlowLiveAppState();
}

class _LendFlowLiveAppState extends ConsumerState<LendFlowLiveApp> {
  final signal = ValueNotifier(0);
  late final GoRouter router;
  StreamSubscription<AuthState>? subscription;
  @override
  void initState() {
    super.initState();
    final client = ref.read(supabaseClientProvider);
    router = GoRouter(
      initialLocation: widget.initialLocation,
      refreshListenable: signal,
      redirect: (context, state) {
        final path = state.uri.path;
        if (path == '/account' || path == '/design-system') return null;
        if (client?.auth.currentUser == null) return '/account';
        if (path == '/' || path == '/login') return '/home';
        return null;
      },
      routes: [
        GoRoute(path: '/', redirect: (_, _) => '/home'),
        GoRoute(path: '/login', redirect: (_, _) => '/account'),
        GoRoute(path: '/account', builder: (_, _) => const AccountPage()),
        GoRoute(
          path: '/design-system',
          builder: (_, state) => DemoStudioPage(
            initialSection: state.uri.queryParameters['section'] ?? 'Overview',
          ),
        ),
        GoRoute(path: '/plans', builder: (_, _) => const LivePlansPage()),
        for (final path in [
          '/home',
          '/loans',
          '/payments',
          '/products',
          '/orders',
          '/profile',
          '/schedule',
          '/statement',
        ])
          GoRoute(
            path: path,
            builder: (_, state) => LendingPage(location: state.uri.path),
          ),
        GoRoute(
          path: '/loans/:id',
          builder: (_, state) => LendingPage(
            location: '/loans',
            loanId: state.pathParameters['id'],
          ),
        ),
        GoRoute(
          path: '/receipt/:id',
          builder: (_, state) => LendingPage(
            location: '/payments',
            paymentId: state.pathParameters['id'],
          ),
        ),
      ],
      errorBuilder: (_, _) => const Scaffold(
        body: SafeArea(
          child: AppStatePanel(
            title: 'Page not found',
            description: 'Return to your account or the design studio.',
          ),
        ),
      ),
    );
    String? previousUser = client?.auth.currentUser?.id;
    subscription = client?.auth.onAuthStateChange.listen((event) {
      final nextUser = event.session?.user.id;
      if (nextUser != previousUser) {
        previousUser = nextUser;
        router.go('/account');
      }
      ref.invalidate(lendingWorkspaceProvider);
      ref.read(lendingSelectionProvider.notifier).select(null);
      signal.value++;
    });
  }

  @override
  void dispose() {
    subscription?.cancel();
    router.dispose();
    signal.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => MaterialApp.router(
    title: 'LendFlow',
    debugShowCheckedModeBanner: false,
    theme: AppTheme.light,
    darkTheme: AppTheme.dark,
    themeMode: ref.watch(demoPreferencesProvider).theme,
    routerConfig: router,
  );
}
