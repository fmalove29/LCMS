import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lendflow_ui/app_ui.dart';
import 'package:widgetbook/widgetbook.dart';

import 'package:lendflow/features/demo/presentation/pages/studio_page.dart';

void main() => runApp(const LendFlowWidgetbook());

class LendFlowWidgetbook extends StatelessWidget {
  const LendFlowWidgetbook({super.key});
  @override
  Widget build(BuildContext context) => Widgetbook.material(
    lightTheme: AppTheme.light,
    darkTheme: AppTheme.dark,
    addons: [
      MaterialThemeAddon(
        themes: [
          WidgetbookTheme(name: 'LendFlow light', data: AppTheme.light),
          WidgetbookTheme(name: 'LendFlow dark', data: AppTheme.dark),
        ],
      ),
    ],
    directories: [
      for (final group in appCatalog)
        WidgetbookCategory(
          name: group.name,
          children: [
            for (final label in group.items)
              WidgetbookComponent(
                name: label,
                useCases: [
                  WidgetbookUseCase(
                    name: 'Interactive specimen',
                    builder: (context) => ProviderScope(
                      child: Scaffold(
                        body: SingleChildScrollView(
                          padding: const EdgeInsets.all(AppTokens.spacingS4),
                          child: DemoStudioSpecimen(
                            section: label,
                            variant: context.knobs.object.dropdown(
                              label: 'Variant',
                              options: AppButtonVariant.values,
                              labelBuilder: (value) => value.name,
                            ),
                            size: context.knobs.object.dropdown(
                              label: 'Size',
                              options: AppButtonSize.values,
                              initialOption: AppButtonSize.medium,
                              labelBuilder: (value) => value.name,
                            ),
                            disabled: context.knobs.boolean(label: 'Disabled'),
                            loading: context.knobs.boolean(label: 'Loading'),
                            error: context.knobs.boolean(label: 'Error'),
                            leading: context.knobs.boolean(
                              label: 'Leading icon',
                              initialValue: true,
                            ),
                            trailing: context.knobs.boolean(
                              label: 'Trailing icon',
                            ),
                            fullWidth: context.knobs.boolean(
                              label: 'Full width',
                            ),
                          ),
                        ),
                      ),
                    ),
                  ),
                ],
              ),
          ],
        ),
    ],
  );
}
