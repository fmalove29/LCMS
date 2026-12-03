import 'package:flutter/material.dart';

import '../foundations/app_tokens.g.dart';
import 'app_components.dart';

class AppSkeleton extends StatefulWidget {
  const AppSkeleton({super.key, this.width, this.height = AppTokens.spacingS4});

  final double? width;
  final double height;

  @override
  State<AppSkeleton> createState() => _AppSkeletonState();
}

class _AppSkeletonState extends State<AppSkeleton>
    with SingleTickerProviderStateMixin {
  late final AnimationController controller = AnimationController(
    vsync: this,
    duration: Duration(milliseconds: (AppTokens.motionSlow * 4).round()),
  );
  late final Animation<double> opacity = Tween(
    begin: 0.45,
    end: 1.0,
  ).animate(controller);

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (MediaQuery.disableAnimationsOf(context)) {
      controller.stop();
    } else if (!controller.isAnimating) {
      controller.repeat(reverse: true);
    }
  }

  @override
  void dispose() {
    controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final block = SizedBox(
      width: widget.width,
      height: widget.height,
      child: DecoratedBox(
        decoration: BoxDecoration(
          color: Theme.of(context).colorScheme.surfaceContainerHighest,
          borderRadius: BorderRadius.circular(AppTokens.radiusMedium),
        ),
      ),
    );
    return ExcludeSemantics(
      child: MediaQuery.disableAnimationsOf(context)
          ? block
          : FadeTransition(opacity: opacity, child: block),
    );
  }
}

enum AppPageSkeletonVariant { account, form, workspace }

class AppPageSkeleton extends StatelessWidget {
  const AppPageSkeleton({
    super.key,
    this.variant = AppPageSkeletonVariant.workspace,
    this.label = 'Loading page',
    this.scrollable = true,
  });

  final AppPageSkeletonVariant variant;
  final String label;
  final bool scrollable;

  @override
  Widget build(BuildContext context) {
    final content = Padding(
      padding: const EdgeInsets.all(AppTokens.spacingS4),
      child: Center(
        child: ConstrainedBox(
          constraints: BoxConstraints(
            maxWidth: variant == AppPageSkeletonVariant.account ? 560 : 1200,
          ),
          child: LayoutBuilder(
            builder: (context, box) {
              final columns = box.maxWidth >= 768 ? 4 : 2;
              final cardWidth =
                  (box.maxWidth - AppTokens.spacingS4 * (columns - 1)) /
                  columns;
              return Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  const FractionallySizedBox(
                    widthFactor: 0.5,
                    alignment: Alignment.centerLeft,
                    child: AppSkeleton(height: AppTokens.spacingS8),
                  ),
                  const SizedBox(height: AppTokens.spacingS3),
                  const FractionallySizedBox(
                    widthFactor: 0.7,
                    alignment: Alignment.centerLeft,
                    child: AppSkeleton(),
                  ),
                  const SizedBox(height: AppTokens.spacingS6),
                  if (variant == AppPageSkeletonVariant.workspace) ...[
                    Wrap(
                      spacing: AppTokens.spacingS4,
                      runSpacing: AppTokens.spacingS4,
                      children: [
                        for (var index = 0; index < 4; index++)
                          SizedBox(
                            width: cardWidth,
                            child: const AppCard(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.stretch,
                                children: [
                                  AppSkeleton(),
                                  SizedBox(height: AppTokens.spacingS4),
                                  AppSkeleton(height: AppTokens.spacingS8),
                                ],
                              ),
                            ),
                          ),
                      ],
                    ),
                    const SizedBox(height: AppTokens.spacingS6),
                  ],
                  AppCard(
                    child: Column(
                      mainAxisSize: MainAxisSize.min,
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        const FractionallySizedBox(
                          widthFactor: 0.4,
                          alignment: Alignment.centerLeft,
                          child: AppSkeleton(height: AppTokens.spacingS5),
                        ),
                        const SizedBox(height: AppTokens.spacingS6),
                        if (variant == AppPageSkeletonVariant.workspace)
                          for (var row = 0; row < 5; row++)
                            const Padding(
                              padding: EdgeInsets.symmetric(
                                vertical: AppTokens.spacingS3,
                              ),
                              child: Row(
                                children: [
                                  Expanded(flex: 2, child: AppSkeleton()),
                                  SizedBox(width: AppTokens.spacingS4),
                                  Expanded(child: AppSkeleton()),
                                  SizedBox(width: AppTokens.spacingS4),
                                  Expanded(child: AppSkeleton()),
                                ],
                              ),
                            )
                        else ...[
                          for (
                            var field = 0;
                            field <
                                (variant == AppPageSkeletonVariant.account
                                    ? 2
                                    : 6);
                            field++
                          ) ...[
                            const FractionallySizedBox(
                              widthFactor: 0.3,
                              alignment: Alignment.centerLeft,
                              child: AppSkeleton(),
                            ),
                            const SizedBox(height: AppTokens.spacingS2),
                            const AppSkeleton(height: AppTokens.spacingS10),
                            const SizedBox(height: AppTokens.spacingS4),
                          ],
                          const FractionallySizedBox(
                            widthFactor: 0.4,
                            alignment: Alignment.centerLeft,
                            child: AppSkeleton(height: AppTokens.spacingS10),
                          ),
                        ],
                      ],
                    ),
                  ),
                ],
              );
            },
          ),
        ),
      ),
    );
    return Semantics(
      label: label,
      liveRegion: true,
      child: ExcludeSemantics(
        child: scrollable ? SingleChildScrollView(child: content) : content,
      ),
    );
  }
}
