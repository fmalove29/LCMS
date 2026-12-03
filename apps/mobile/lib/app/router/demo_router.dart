import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../features/account/presentation/account_page.dart';
import 'package:lendflow_ui/app_ui.dart';

import '../../features/demo/presentation/pages/customer_pages.dart';
import '../../features/demo/presentation/pages/profile_login_pages.dart';
import '../../features/demo/presentation/pages/studio_page.dart';
import '../../features/demo/presentation/providers/demo_providers.dart';
import '../../features/demo/presentation/widgets/demo_widgets.dart';
import '../demo_preferences.dart';

GoRouter createDemoRouter(
  WidgetRef ref, {
  String initialLocation = '/design-system',
}) => GoRouter(
  initialLocation: initialLocation,
  redirect: (context, state) {
    final location = state.uri.path, session = ref.read(demoSessionProvider);
    if (location == '/design-system' ||
        location == '/login' ||
        location == '/account') {
      return null;
    }
    if (location == '/') return session.signedIn ? '/home' : '/login';
    if (!session.signedIn) return '/login';
    if (session.requiresPasswordChange && location != '/password-change') {
      return '/password-change';
    }
    return null;
  },
  routes: [
    GoRoute(path: '/account', builder: (context, state) => const AccountPage()),
    GoRoute(path: '/', redirect: (context, state) => '/login'),
    GoRoute(
      path: '/design-system',
      builder: (context, state) => DemoStudioPage(
        initialSection: state.uri.queryParameters['section'] ?? 'Overview',
      ),
    ),
    GoRoute(path: '/login', builder: (context, state) => const DemoLoginPage()),
    GoRoute(
      path: '/password-change',
      builder: (context, state) => const DemoLoginPage(passwordChange: true),
    ),
    ShellRoute(
      builder: (context, state, child) => DemoCustomerShell(
        location: state.uri.path,
        onTheme: (theme) =>
            ref.read(demoPreferencesProvider.notifier).setTheme(theme),
        child: child,
      ),
      routes: [
        GoRoute(
          path: '/home',
          builder: (context, state) => const DemoHomePage(),
        ),
        GoRoute(
          path: '/loans',
          builder: (context, state) => const DemoLoansPage(),
        ),
        GoRoute(
          path: '/loans/:id',
          builder: (context, state) =>
              DemoLoanDetailsPage(id: state.pathParameters['id']!),
        ),
        GoRoute(
          path: '/payments',
          builder: (context, state) => const DemoPaymentsPage(),
        ),
        GoRoute(
          path: '/receipt/:id',
          builder: (context, state) =>
              DemoReceiptPage(id: state.pathParameters['id']!),
        ),
        GoRoute(
          path: '/profile',
          builder: (context, state) => const DemoProfilePage(),
        ),
        GoRoute(
          path: '/notifications',
          builder: (context, state) => const DemoNotificationsPage(),
        ),
        GoRoute(
          path: '/schedule',
          builder: (context, state) =>
              const DemoStatementPage(scheduleOnly: true),
        ),
        GoRoute(
          path: '/statement',
          builder: (context, state) => const DemoStatementPage(),
        ),
        GoRoute(
          path: '/help',
          builder: (context, state) => const DemoHelpPage(),
        ),
        GoRoute(
          path: '/change-password',
          builder: (context, state) =>
              const DemoLoginPage(passwordChange: true),
        ),
      ],
    ),
  ],
  errorBuilder: (context, state) => const Scaffold(
    body: SafeArea(
      child: AppStatePanel(
        title: 'Page not found',
        description:
            'Open the design-system studio or return to your demonstration account.',
      ),
    ),
  ),
);
