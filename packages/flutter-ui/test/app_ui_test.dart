import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:lendflow_ui/app_ui.dart';

void main() {
  test('currency parsing preserves centavos and rejects excess precision', () {
    expect(parseAppCentavos('₱ 1,234.56'), 123456);
    expect(parseAppCentavos('0.01'), 1);
    expect(parseAppCentavos('123.456'), isNull);
    expect(parseAppCentavos('-1.00'), isNull);
    expect(parseAppCentavos('9007199254740992'), isNull);
  });

  testWidgets(
    'currency field reports invalid precision and keeps entered text',
    (tester) async {
      int? amount = 10000;
      await tester.pumpWidget(
        MaterialApp(
          theme: AppTheme.light,
          home: Scaffold(
            body: StatefulBuilder(
              builder: (context, update) => AppCurrencyInput(
                label: 'Payment amount',
                valueMinor: amount,
                onValueChanged: (value) => update(() => amount = value),
              ),
            ),
          ),
        ),
      );
      await tester.enterText(find.byType(TextFormField), '123.456');
      await tester.pump();
      expect(amount, isNull);
      expect(
        find.text('Enter an amount in range with up to two decimal places.'),
        findsOneWidget,
      );
      await tester.enterText(find.byType(TextFormField), '123.45');
      await tester.pump();
      expect(amount, 12345);
      expect(tester.takeException(), isNull);
    },
  );

  testWidgets('loading button blocks duplicate actions', (tester) async {
    var clicks = 0;
    await tester.pumpWidget(
      MaterialApp(
        theme: AppTheme.light,
        home: Scaffold(
          body: AppButton(
            label: 'Post demo payment',
            loading: true,
            onPressed: () => clicks++,
          ),
        ),
      ),
    );
    await tester.tap(find.text('Post demo payment'));
    expect(clicks, 0);
    expect(find.byType(CircularProgressIndicator), findsOneWidget);
  });

  testWidgets('field validation and status labels remain readable', (
    tester,
  ) async {
    final key = GlobalKey<FormState>();
    await tester.pumpWidget(
      MaterialApp(
        theme: AppTheme.dark,
        home: Scaffold(
          body: Form(
            key: key,
            child: Column(
              children: [
                AppInput(
                  label: 'Customer name',
                  validator: (value) => value == null || value.isEmpty
                      ? 'Customer name is required.'
                      : null,
                ),
                AppStatusBadge(status: appStatus('approval', 'ForReview')),
              ],
            ),
          ),
        ),
      ),
    );
    key.currentState!.validate();
    await tester.pump();
    expect(find.text('Customer name is required.'), findsOneWidget);
    expect(find.text('For Review'), findsOneWidget);
    expect(() => appStatus('loan', 'ForReview'), throwsArgumentError);
  });

  test('Material 3 themes use generated semantic colors', () {
    expect(AppTheme.light.useMaterial3, isTrue);
    expect(AppTheme.light.colorScheme.primary, AppTokens.themeLightPrimary);
    expect(AppTheme.dark.colorScheme.primary, AppTokens.themeDarkPrimary);
    expect(AppTheme.dark.brightness, Brightness.dark);
  });

  for (final theme in [AppTheme.light, AppTheme.dark]) {
    testWidgets(
      '${theme.brightness.name} state panel wraps text and exposes action',
      (tester) async {
        var retry = false;
        final semantics = tester.ensureSemantics();
        try {
          await tester.pumpWidget(
            MaterialApp(
              theme: theme,
              home: Scaffold(
                body: AppStatePanel(
                  title: 'Service unavailable',
                  description: 'Please check your connection and try again.',
                  liveRegion: true,
                  action: FilledButton(
                    onPressed: () => retry = true,
                    child: const Text('Retry'),
                  ),
                ),
              ),
            ),
          );
          expect(find.text('Service unavailable'), findsOneWidget);
          await tester.tap(find.text('Retry'));
          expect(retry, isTrue);
          expect(tester.takeException(), isNull);
        } finally {
          semantics.dispose();
        }
      },
    );
  }
}
