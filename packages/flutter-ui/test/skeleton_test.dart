import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:lendflow_ui/app_ui.dart';

void main() {
  testWidgets(
    'page skeletons expose one loading label and stay static with reduced motion',
    (tester) async {
      final semantics = tester.ensureSemantics();
      tester.view.physicalSize = const Size(320, 800);
      tester.view.devicePixelRatio = 1;
      addTearDown(tester.view.resetPhysicalSize);
      addTearDown(tester.view.resetDevicePixelRatio);
      try {
        for (final variant in AppPageSkeletonVariant.values) {
          await tester.pumpWidget(
            MaterialApp(
              theme: AppTheme.dark,
              home: MediaQuery(
                data: const MediaQueryData(disableAnimations: true),
                child: Scaffold(
                  body: AppPageSkeleton(
                    key: ValueKey(variant),
                    variant: variant,
                    label: 'Loading saved records',
                  ),
                ),
              ),
            ),
          );
          await tester.pumpAndSettle();
          expect(
            find.bySemanticsLabel('Loading saved records'),
            findsOneWidget,
          );
          expect(find.byType(AppSkeleton), findsWidgets);
          expect(tester.takeException(), isNull, reason: variant.name);
          expect(tester.binding.transientCallbackCount, 0);
        }
      } finally {
        semantics.dispose();
      }
    },
  );
}
