import 'package:flutter/material.dart';

import '../foundations/app_tokens.g.dart';

/// Place at the top of the page body while the host is loading.
class AppTopLoader extends StatelessWidget {
  const AppTopLoader({super.key, this.label = 'Loading page'});

  final String label;

  @override
  Widget build(BuildContext context) {
    final reducedMotion = MediaQuery.disableAnimationsOf(context);
    final primary = Theme.of(context).colorScheme.primary;
    return LinearProgressIndicator(
      value: reducedMotion ? 1 : null,
      minHeight: AppTokens.spacingS1,
      borderRadius: BorderRadius.zero,
      color: primary,
      backgroundColor: primary.withValues(alpha: 0.2),
      semanticsLabel: label,
      semanticsValue: reducedMotion ? '' : null,
    );
  }
}
