import 'package:flutter/material.dart';
import 'package:lendflow_ui/app_ui.dart';
import 'package:lendflow/features/demo/presentation/pages/studio_page.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:lendflow/app/demo_app.dart';
import 'package:lendflow/app/demo_preferences.dart';
import 'package:lendflow/features/demo/data/local_demo_repository.dart';
import 'package:lendflow/features/demo/presentation/providers/demo_providers.dart';

void main() {
  testWidgets('every native catalog specimen renders at compact width', (
    tester,
  ) async {
    tester.view.physicalSize = const Size(390, 1000);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);
    for (final group in appCatalog) {
      for (final label in group.items) {
        await tester.pumpWidget(
          ProviderScope(
            key: ValueKey(label),
            child: MaterialApp(
              theme: AppTheme.light,
              home: Scaffold(
                body: SingleChildScrollView(
                  padding: const EdgeInsets.all(16),
                  child: DemoStudioSpecimen(section: label),
                ),
              ),
            ),
          ),
        );
        await settleDemo(tester);
        expect(tester.takeException(), isNull, reason: label);
      }
    }
  });

  test('shared fixtures reconcile installment and customer balances', () async {
    final snapshot = await const LocalDemoRepository().load();
    final customer = snapshot.customers.first;
    expect(snapshot.loansFor(customer.id).length, 2);
    final expected =
        snapshot
            .loansFor(customer.id)
            .fold(0, (sum, loan) => sum + loan.totalPayable) -
        snapshot.totalPaidFor(customer.id);
    expect(snapshot.balanceFor(customer.id), expected);
    for (final loan in snapshot.loans) {
      expect(loan.totalPayable, loan.principal + loan.interest);
      expect(
        loan.schedule.every(
          (installment) => snapshot.installmentBalance(installment) >= 0,
        ),
        isTrue,
      );
    }
  });

  testWidgets('studio loads without connecting to the API', (tester) async {
    await tester.pumpWidget(const ProviderScope(child: LendFlowDemoApp()));
    await settleDemo(tester);
    expect(find.text('LendFlow Studio'), findsOneWidget);
    expect(find.text('One system. Every transaction.'), findsOneWidget);
    expect(find.text('Preview controls'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });

  testWidgets('demo login reaches customer dashboard and loans', (
    tester,
  ) async {
    tester.view.physicalSize = const Size(390, 900);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);
    await tester.pumpWidget(
      const ProviderScope(child: LendFlowDemoApp(initialLocation: '/login')),
    );
    await settleDemo(tester);
    await tester.ensureVisible(find.text('Sign in to demo'));
    await tester.tap(find.text('Sign in to demo'));
    await settleDemo(tester);
    expect(find.text('Total outstanding balance'), findsOneWidget);
    expect(find.text('Amara'), findsOneWidget);
    expect(find.text('Service connected'), findsNothing);
    await tester.tap(find.byType(NavigationDestination).at(1));
    await settleDemo(tester);
    expect(find.text('LA-2026-000001'), findsOneWidget);
    expect(find.text('LA-2026-000002'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });

  testWidgets('privacy mode masks customer balances in the dark theme', (
    tester,
  ) async {
    final container = ProviderContainer();
    addTearDown(container.dispose);
    container.read(demoSessionProvider.notifier).signIn();
    container.read(demoPreferencesProvider.notifier).setTheme(ThemeMode.dark);
    container.read(demoPreferencesProvider.notifier).setMasked(true);
    await tester.pumpWidget(
      UncontrolledProviderScope(
        container: container,
        child: const LendFlowDemoApp(initialLocation: '/home'),
      ),
    );
    await settleDemo(tester);
    expect(find.text('₱ ••••••'), findsWidgets);
    expect(find.text('₱14,162.50'), findsNothing);
    expect(
      Theme.of(tester.element(find.byType(Scaffold).first)).brightness,
      Brightness.dark,
    );
    expect(tester.takeException(), isNull);
  });

  testWidgets('narrow customer dashboard supports 200 percent text', (
    tester,
  ) async {
    tester.view.physicalSize = const Size(320, 900);
    tester.view.devicePixelRatio = 1;
    tester.platformDispatcher.textScaleFactorTestValue = 2;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);
    addTearDown(tester.platformDispatcher.clearTextScaleFactorTestValue);
    final container = ProviderContainer();
    addTearDown(container.dispose);
    container.read(demoSessionProvider.notifier).signIn();
    await tester.pumpWidget(
      UncontrolledProviderScope(
        container: container,
        child: const LendFlowDemoApp(initialLocation: '/home'),
      ),
    );
    await settleDemo(tester);
    expect(find.text('Total outstanding balance'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });

  testWidgets('simulated errors offer a recoverable retry', (tester) async {
    final container = ProviderContainer();
    addTearDown(container.dispose);
    container.read(demoSessionProvider.notifier).signIn();
    container.read(demoViewProvider.notifier).set(DemoViewState.error);
    await tester.pumpWidget(
      UncontrolledProviderScope(
        container: container,
        child: const LendFlowDemoApp(initialLocation: '/home'),
      ),
    );
    await settleDemo(tester);
    expect(
      find.text('Unable to load your demonstration account'),
      findsOneWidget,
    );
    await tester.tap(find.text('Try again'));
    await settleDemo(tester);
    expect(find.text('Total outstanding balance'), findsOneWidget);
  });
}

Future<void> settleDemo(WidgetTester tester) async {
  await tester.pump(const Duration(milliseconds: 600));
  await tester.pump(const Duration(milliseconds: 600));
  await tester.pump();
}
