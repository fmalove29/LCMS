import 'package:flutter/material.dart';

import '../foundations/app_tokens.g.dart';

/// Accessible, wrapping feedback panel. Data and retry state belong to the caller.
class AppStatePanel extends StatelessWidget {
  const AppStatePanel({
    super.key,
    required this.title,
    required this.description,
    this.icon,
    this.action,
    this.liveRegion = false,
  });

  final String title;
  final String description;
  final IconData? icon;
  final Widget? action;
  final bool liveRegion;

  @override
  Widget build(BuildContext context) => Semantics(
    liveRegion: liveRegion,
    child: Card(
      child: Padding(
        padding: const EdgeInsets.all(AppTokens.spacingS6),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          mainAxisSize: MainAxisSize.min,
          children: [
            if (icon != null) ...[
              ExcludeSemantics(
                child: Icon(icon, color: Theme.of(context).colorScheme.primary),
              ),
              const SizedBox(height: AppTokens.spacingS4),
            ],
            Semantics(
              header: true,
              child: Text(title, style: Theme.of(context).textTheme.titleLarge),
            ),
            const SizedBox(height: AppTokens.spacingS2),
            Text(description, style: Theme.of(context).textTheme.bodyLarge),
            if (action != null) ...[
              const SizedBox(height: AppTokens.spacingS4),
              action!,
            ],
          ],
        ),
      ),
    ),
  );
}
