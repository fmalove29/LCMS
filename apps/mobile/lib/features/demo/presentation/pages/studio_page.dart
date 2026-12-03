import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:lendflow_ui/app_ui.dart';

import '../../../../app/demo_preferences.dart';
import '../../domain/demo_models.dart';
import '../providers/demo_providers.dart';
import '../widgets/demo_widgets.dart';

class DemoStudioPage extends ConsumerStatefulWidget {
  const DemoStudioPage({super.key, this.initialSection = 'Overview'});
  final String initialSection;
  @override
  ConsumerState<DemoStudioPage> createState() => _DemoStudioPageState();
}

class _DemoStudioPageState extends ConsumerState<DemoStudioPage> {
  late String section = widget.initialSection;
  AppButtonVariant variant = AppButtonVariant.primary;
  AppButtonSize size = AppButtonSize.medium;
  bool disabled = false,
      loading = false,
      error = false,
      leading = true,
      trailing = false,
      fullWidth = false;
  double previewWidth = 390;
  void reset() => setState(() {
    variant = AppButtonVariant.primary;
    size = AppButtonSize.medium;
    disabled = loading = error = trailing = fullWidth = false;
    leading = true;
    previewWidth = 390;
  });
  @override
  Widget build(BuildContext context) {
    final preferences = ref.watch(demoPreferencesProvider);
    return LayoutBuilder(
      builder: (context, constraints) {
        final expanded = constraints.maxWidth >= 1024;
        Widget navigation() => Material(
          color: Theme.of(context).colorScheme.surface,
          child: ListView(
            padding: const EdgeInsets.all(AppTokens.spacingS3),
            children: [
              const Padding(
                padding: EdgeInsets.all(AppTokens.spacingS3),
                child: Text(
                  'LENDFLOW · UADS 0.2',
                  style: TextStyle(fontWeight: FontWeight.w600),
                ),
              ),
              for (final group in appCatalog)
                ExpansionTile(
                  initiallyExpanded: group.items.contains(section),
                  title: Text(
                    group.name,
                    style: Theme.of(context).textTheme.labelLarge,
                  ),
                  children: [
                    for (final label in group.items)
                      ListTile(
                        dense: true,
                        selected: section == label,
                        title: Text(label),
                        onTap: () {
                          setState(() => section = label);
                          if (!expanded) Navigator.pop(context);
                        },
                      ),
                  ],
                ),
              const Divider(),
              ListTile(
                leading: const Icon(AppIcons.profile),
                title: const Text('Supabase account'),
                onTap: () => context.go('/account'),
              ),
              ListTile(
                title: const Text('Open customer demo'),
                onTap: () => context.go('/login'),
              ),
            ],
          ),
        );
        final controls = AppCard(
          title: 'Preview controls',
          trailing: IconButton(
            tooltip: 'Reset preview controls',
            icon: const Icon(AppIcons.retry),
            onPressed: reset,
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              LayoutBuilder(
                builder: (context, box) {
                  final width = box.maxWidth >= 600
                      ? (box.maxWidth - AppTokens.spacingS4) / 2
                      : box.maxWidth;
                  return Wrap(
                    spacing: AppTokens.spacingS4,
                    runSpacing: AppTokens.spacingS4,
                    children: [
                      SizedBox(
                        width: width,
                        child: AppSelect(
                          label: 'Theme',
                          value: preferences.theme.name,
                          options: ThemeMode.values
                              .map((mode) => mode.name)
                              .toList(),
                          onChanged: (value) => ref
                              .read(demoPreferencesProvider.notifier)
                              .setTheme(ThemeMode.values.byName(value)),
                        ),
                      ),
                      SizedBox(
                        width: width,
                        child: AppSelect(
                          label: 'Viewport width',
                          value: '${previewWidth.toInt()}',
                          options: const ['320', '390', '768', '1280', '1440'],
                          onChanged: (value) => setState(
                            () => previewWidth = double.parse(value),
                          ),
                        ),
                      ),
                      SizedBox(
                        width: width,
                        child: AppSelect(
                          label: 'Variant',
                          value: variant.name,
                          options: AppButtonVariant.values
                              .map((v) => v.name)
                              .toList(),
                          onChanged: (value) => setState(
                            () =>
                                variant = AppButtonVariant.values.byName(value),
                          ),
                        ),
                      ),
                      SizedBox(
                        width: width,
                        child: AppSelect(
                          label: 'Size',
                          value: size.name,
                          options: AppButtonSize.values
                              .map((v) => v.name)
                              .toList(),
                          onChanged: (value) => setState(
                            () => size = AppButtonSize.values.byName(value),
                          ),
                        ),
                      ),
                    ],
                  );
                },
              ),
              const SizedBox(height: AppTokens.spacingS3),
              Wrap(
                spacing: AppTokens.spacingS4,
                children: [
                  for (final option in [
                    (
                      label: 'Disabled',
                      value: disabled,
                      setter: (bool v) => setState(() => disabled = v),
                    ),
                    (
                      label: 'Loading',
                      value: loading,
                      setter: (bool v) => setState(() => loading = v),
                    ),
                    (
                      label: 'Validation error',
                      value: error,
                      setter: (bool v) => setState(() => error = v),
                    ),
                    (
                      label: 'Leading icon',
                      value: leading,
                      setter: (bool v) => setState(() => leading = v),
                    ),
                    (
                      label: 'Trailing icon',
                      value: trailing,
                      setter: (bool v) => setState(() => trailing = v),
                    ),
                    (
                      label: 'Full width',
                      value: fullWidth,
                      setter: (bool v) => setState(() => fullWidth = v),
                    ),
                  ])
                    SizedBox(
                      width: math.min(240, constraints.maxWidth - 96),
                      child: SwitchListTile(
                        contentPadding: EdgeInsets.zero,
                        title: Text(
                          option.label,
                          style: Theme.of(context).textTheme.bodyMedium,
                        ),
                        value: option.value,
                        onChanged: option.setter,
                      ),
                    ),
                ],
              ),
            ],
          ),
        );
        final content = DemoPageBody(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Text(
                section == 'Overview'
                    ? 'One system. Every transaction.'
                    : section,
                style: Theme.of(context).textTheme.headlineSmall,
              ),
              const SizedBox(height: AppTokens.spacingS2),
              Text(
                'Unified Application Design System · Native Flutter',
                style: TextStyle(
                  color: Theme.of(context).colorScheme.onSurfaceVariant,
                ),
              ),
              const SizedBox(height: AppTokens.spacingS6),
              if (section == 'Overview') ...[
                AppCard(
                  title: 'Designed to make every detail count.',
                  description:
                      'Shared tokens, native interactions, and a consistent financial language.',
                  child: Wrap(
                    spacing: AppTokens.spacingS4,
                    runSpacing: AppTokens.spacingS3,
                    children: [
                      for (final group in appCatalog)
                        ActionChip(
                          label: Text(group.name),
                          onPressed: () =>
                              setState(() => section = group.items.first),
                        ),
                    ],
                  ),
                ),
                const SizedBox(height: AppTokens.spacingS4),
              ],
              controls,
              const SizedBox(height: AppTokens.spacingS6),
              Row(
                children: [
                  Expanded(
                    child: Text(
                      'Live preview · ${previewWidth.toInt()} logical pixels',
                      style: Theme.of(context).textTheme.titleSmall,
                    ),
                  ),
                  const Icon(AppIcons.studio, size: AppTokens.iconSmall),
                ],
              ),
              const SizedBox(height: AppTokens.spacingS3),
              LayoutBuilder(
                builder: (context, box) => Align(
                  alignment: AlignmentDirectional.topCenter,
                  child: FittedBox(
                    fit: BoxFit.scaleDown,
                    alignment: Alignment.topCenter,
                    child: SizedBox(
                      width: previewWidth,
                      child: DemoStudioSpecimen(
                        section: section,
                        variant: variant,
                        size: size,
                        disabled: disabled,
                        loading: loading,
                        error: error,
                        leading: leading,
                        trailing: trailing,
                        fullWidth: fullWidth,
                      ),
                    ),
                  ),
                ),
              ),
              const SizedBox(height: AppTokens.spacingS6),
              AppCard(
                title: 'Usage & implementation',
                description: 'Equivalent contracts, adapted to each platform.',
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    const Text(
                      'Use shared tokens and native semantics. Keep API access, permissions and financial rules outside shared widgets.',
                    ),
                    const SizedBox(height: AppTokens.spacingS4),
                    const Text(
                      'Flutter Dart',
                      style: TextStyle(fontWeight: FontWeight.w600),
                    ),
                    const SizedBox(height: AppTokens.spacingS2),
                    SelectableText(
                      appExamples[section.toLowerCase().replaceAll(
                            ' ',
                            '-',
                          )]?['flutter'] ??
                          "AppButton(\n  label: 'Create customer',\n  variant: AppButtonVariant.${variant.name},\n  size: AppButtonSize.${size.name},\n  loading: $loading,\n  onPressed: ${disabled ? 'null' : '() {}'},\n)",
                      style: Theme.of(context).textTheme.bodySmall,
                    ),
                    TextButton.icon(
                      onPressed: () async {
                        await Clipboard.setData(
                          ClipboardData(
                            text:
                                appExamples[section.toLowerCase().replaceAll(
                                  ' ',
                                  '-',
                                )]?['flutter'] ??
                                "AppButton(label: 'Create customer', variant: AppButtonVariant.${variant.name}, onPressed: () {})",
                          ),
                        );
                        if (context.mounted) {
                          ScaffoldMessenger.of(context).showSnackBar(
                            const SnackBar(
                              content: Text('Flutter example copied.'),
                            ),
                          );
                        }
                      },
                      icon: const Icon(
                        AppIcons.copy,
                        size: AppTokens.iconSmall,
                      ),
                      label: const Text('Copy Flutter code'),
                    ),
                    const Divider(),
                    const Text(
                      'React TypeScript',
                      style: TextStyle(fontWeight: FontWeight.w600),
                    ),
                    const SizedBox(height: AppTokens.spacingS2),
                    SelectableText(
                      appExamples[section.toLowerCase().replaceAll(
                            ' ',
                            '-',
                          )]?['react'] ??
                          '<AppButton variant="${variant.name}" size="${size.name}">Create customer</AppButton>',
                      style: Theme.of(context).textTheme.bodySmall,
                    ),
                    TextButton.icon(
                      onPressed: () async {
                        await Clipboard.setData(
                          ClipboardData(
                            text:
                                appExamples[section.toLowerCase().replaceAll(
                                  ' ',
                                  '-',
                                )]?['react'] ??
                                '<AppButton variant="${variant.name}">Create customer</AppButton>',
                          ),
                        );
                        if (context.mounted) {
                          ScaffoldMessenger.of(context).showSnackBar(
                            const SnackBar(
                              content: Text('React example copied.'),
                            ),
                          );
                        }
                      },
                      icon: const Icon(
                        AppIcons.copy,
                        size: AppTokens.iconSmall,
                      ),
                      label: const Text('Copy React code'),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: AppTokens.spacingS4),
              const AppCard(
                title: 'Accessibility notes',
                child: Text(
                  'Native semantics, visible focus, 48px touch targets, scalable text, and labels alongside status colors. Test both themes and large text. Honor reduced motion and provide text alternatives for charts.',
                ),
              ),
              const SizedBox(height: AppTokens.spacingS4),
              AppButton(
                label: 'Open customer demo',
                variant: AppButtonVariant.outline,
                leadingIcon: AppIcons.profile,
                onPressed: () => context.go('/login'),
              ),
              const SizedBox(height: AppTokens.spacingS4),
              const DemoNotice(),
            ],
          ),
        );
        return Scaffold(
          appBar: AppBar(
            title: const Text('LendFlow Studio'),
            actions: [
              IconButton(
                tooltip: 'Open customer demo',
                icon: const Icon(AppIcons.profile),
                onPressed: () => context.go('/login'),
              ),
            ],
          ),
          drawer: expanded
              ? null
              : Drawer(child: SafeArea(child: navigation())),
          body: SafeArea(
            child: Row(
              children: [
                if (expanded)
                  SizedBox(
                    width: AppTokens.componentSidebarExpanded,
                    child: navigation(),
                  ),
                Expanded(child: content),
              ],
            ),
          ),
        );
      },
    );
  }
}

class DemoStudioSpecimen extends ConsumerStatefulWidget {
  const DemoStudioSpecimen({
    super.key,
    required this.section,
    this.variant = AppButtonVariant.primary,
    this.size = AppButtonSize.medium,
    this.disabled = false,
    this.loading = false,
    this.error = false,
    this.leading = true,
    this.trailing = false,
    this.fullWidth = false,
  });
  final String section;
  final AppButtonVariant variant;
  final AppButtonSize size;
  final bool disabled, loading, error, leading, trailing, fullWidth;
  @override
  ConsumerState<DemoStudioSpecimen> createState() => _DemoStudioSpecimenState();
}

class _DemoStudioSpecimenState extends ConsumerState<DemoStudioSpecimen> {
  bool checked = true;
  bool topLoaderActive = true;
  bool skeletonActive = true;
  String selected = 'Cash loan',
      tabChoice = 'Overview',
      chart = 'area',
      search = '';
  String? selectedCustomer, selectedProduct;
  String sheetLoanType = 'All loans';
  int page = 0;
  int? currencyValue = 1250000;
  String selectValue = 'Cash';
  void completed() => ScaffoldMessenger.of(context).showSnackBar(
    const SnackBar(content: Text('Demonstration action completed.')),
  );
  @override
  Widget build(BuildContext context) => DemoDataView(
    builder: (context, snapshot, customer) {
      if (snapshot.loans.isEmpty) {
        return AppStatePanel(
          title: 'No demonstration records',
          description:
              'Reset the preview state to restore the shared fixtures.',
          action: AppButton(
            label: 'Restore demo',
            onPressed: () =>
                ref.read(demoViewProvider.notifier).set(DemoViewState.ready),
          ),
        );
      }
      final section = widget.section.toLowerCase(),
          loan = snapshot.loans.first,
          colors = Theme.of(context).colorScheme;
      if (section == 'colors') {
        return AppCard(
          title: 'Semantic colors',
          child: Wrap(
            spacing: AppTokens.spacingS3,
            runSpacing: AppTokens.spacingS3,
            children: [
              for (final token in [
                (name: 'Primary', color: colors.primary),
                (name: 'Surface', color: colors.surface),
                (name: 'Text', color: colors.onSurface),
                (name: 'Error', color: colors.error),
                (name: 'Outline', color: colors.outline),
                (name: 'Muted', color: colors.surfaceContainerHighest),
              ])
                SizedBox(
                  width: 88,
                  child: Column(
                    children: [
                      Container(
                        height: 64,
                        decoration: BoxDecoration(
                          color: token.color,
                          border: Border.all(color: colors.outlineVariant),
                          borderRadius: BorderRadius.circular(
                            AppTokens.radiusControl,
                          ),
                        ),
                      ),
                      const SizedBox(height: AppTokens.spacingS2),
                      Text(
                        token.name,
                        style: Theme.of(context).textTheme.labelSmall,
                      ),
                    ],
                  ),
                ),
            ],
          ),
        );
      }
      if (section == 'typography') {
        return AppCard(
          title: 'Inter type scale',
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              for (final type in [
                (label: 'Display', size: AppTokens.typeDisplaySize),
                (label: 'Page title', size: AppTokens.typePageSize),
                (label: 'Section', size: AppTokens.typeSectionSize),
                (label: 'Body', size: AppTokens.typeBodySize),
                (label: 'Caption', size: AppTokens.typeCaptionSize),
                (label: 'Financial', size: AppTokens.typeFinancialSize),
              ])
                Padding(
                  padding: const EdgeInsets.only(bottom: AppTokens.spacingS4),
                  child: Text(
                    type.label == 'Financial'
                        ? '₱125,500.00'
                        : '${type.label} · LendFlow',
                    style: TextStyle(
                      fontSize: type.size,
                      fontWeight: type.label == 'Body'
                          ? FontWeight.w400
                          : FontWeight.w600,
                    ),
                  ),
                ),
            ],
          ),
        );
      }
      if (section == 'spacing') {
        return AppCard(
          title: '4-point spacing',
          child: Column(
            children: [
              for (final space in [
                AppTokens.spacingS1,
                AppTokens.spacingS2,
                AppTokens.spacingS3,
                AppTokens.spacingS4,
                AppTokens.spacingS6,
                AppTokens.spacingS8,
                AppTokens.spacingS10,
                AppTokens.spacingS12,
                AppTokens.spacingS16,
              ])
                Padding(
                  padding: const EdgeInsets.only(bottom: AppTokens.spacingS3),
                  child: Row(
                    children: [
                      SizedBox(width: 64, child: Text('${space.toInt()}px')),
                      Container(
                        width: space,
                        height: AppTokens.spacingS3,
                        color: colors.primary,
                      ),
                    ],
                  ),
                ),
            ],
          ),
        );
      }
      if (section == 'border radius' || section == 'elevation') {
        return AppCard(
          title: widget.section,
          child: Wrap(
            spacing: AppTokens.spacingS4,
            runSpacing: AppTokens.spacingS4,
            children: [
              for (final radius in [
                AppTokens.radiusSmall,
                AppTokens.radiusMedium,
                AppTokens.radiusControl,
                AppTokens.radiusCard,
                AppTokens.radiusDialog,
              ])
                Container(
                  width: 96,
                  height: 72,
                  alignment: Alignment.center,
                  decoration: BoxDecoration(
                    color: colors.surfaceContainerHighest,
                    borderRadius: BorderRadius.circular(radius),
                    border: Border.all(color: colors.outlineVariant),
                  ),
                  child: Text('${radius.toInt()}px'),
                ),
            ],
          ),
        );
      }
      if (section == 'iconography') {
        return AppCard(
          title: 'Lucide icon registry',
          child: Wrap(
            spacing: AppTokens.spacingS6,
            runSpacing: AppTokens.spacingS6,
            children: [
              for (final icon in [
                AppIcons.dashboard,
                AppIcons.loans,
                AppIcons.payments,
                AppIcons.receipt,
                AppIcons.calendar,
                AppIcons.profile,
                AppIcons.search,
                AppIcons.filter,
                AppIcons.security,
                AppIcons.notifications,
                AppIcons.settings,
                AppIcons.studio,
              ])
                Icon(icon, size: AppTokens.iconLarge),
            ],
          ),
        );
      }
      if (section == 'breakpoints') {
        return const AppCard(
          title: 'Adaptive layout',
          child: Text(
            'Compact <600\nMedium 600–839\nExpanded ≥840\n\nUse the logical-width preview control to verify reflow.',
          ),
        );
      }
      if (section == 'buttons' ||
          section == 'overview' ||
          section == 'motion') {
        return AppCard(
          title: 'Action hierarchy',
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Align(
                alignment: AlignmentDirectional.centerStart,
                child: AppButton(
                  label: 'Create customer',
                  variant: widget.variant,
                  size: widget.size,
                  loading: widget.loading,
                  fullWidth: widget.fullWidth,
                  leadingIcon: widget.leading ? AppIcons.add : null,
                  trailingIcon: widget.trailing ? AppIcons.next : null,
                  onPressed: widget.disabled ? null : completed,
                ),
              ),
              if (widget.error)
                Padding(
                  padding: const EdgeInsets.only(top: AppTokens.spacingS2),
                  child: Text(
                    'Unable to save the demonstration record. Try again.',
                    style: TextStyle(color: colors.error),
                  ),
                ),
              const SizedBox(height: AppTokens.spacingS6),
              Wrap(
                spacing: AppTokens.spacingS2,
                runSpacing: AppTokens.spacingS2,
                children: [
                  for (final variant in AppButtonVariant.values)
                    AppButton(
                      label: variant.name,
                      variant: variant,
                      onPressed: widget.disabled ? null : completed,
                    ),
                ],
              ),
              const SizedBox(height: AppTokens.spacingS4),
              const Wrap(
                spacing: AppTokens.spacingS2,
                runSpacing: AppTokens.spacingS2,
                children: [
                  AppButton(label: 'Loading', loading: true),
                  AppButton(label: 'Disabled'),
                ],
              ),
            ],
          ),
        );
      }
      if (section == 'currency input') {
        return AppCurrencyInput(
          label: 'Payment amount (PHP)',
          valueMinor: currencyValue,
          onValueChanged: (value) => setState(() => currencyValue = value),
          enabled: !widget.disabled,
          error: widget.error
              ? 'Payment amount must be greater than zero.'
              : null,
          helper: 'Editable decimals; grouped display when leaving the field.',
        );
      }
      if ([
        'inputs',
        'currency input',
        'customer enrollment',
        'transaction form',
        'loan application',
        'payment recording',
        'login',
      ].contains(section)) {
        return AppCard(
          title: 'Labeled fields',
          child: Column(
            children: [
              AppInput(
                label: 'Customer name',
                required: true,
                enabled: !widget.disabled,
                error: widget.error ? 'Customer name is required.' : null,
                helper: 'Fictional demonstration details only.',
              ),
              const SizedBox(height: AppTokens.spacingS4),
              AppInput(
                label: 'Principal amount (PHP)',
                initialValue: '12500.00',
                keyboardType: const TextInputType.numberWithOptions(
                  decimal: true,
                ),
                enabled: !widget.disabled,
              ),
              const SizedBox(height: AppTokens.spacingS4),
              AppSelect(
                label: 'Loan type',
                value: selected,
                options: const ['Cash loan', 'Item loan'],
                onChanged: widget.disabled
                    ? null
                    : (value) => setState(() => selected = value),
              ),
              const SizedBox(height: AppTokens.spacingS4),
              const AppInput(
                label: 'Interest rate',
                initialValue: '3.00% per whole loan term',
                readOnly: true,
              ),
              const SizedBox(height: AppTokens.spacingS4),
              AppInput(
                label: 'Remarks',
                maxLines: 3,
                enabled: !widget.disabled,
              ),
              const SizedBox(height: AppTokens.spacingS4),
              AppFileUpload(
                label: 'Supporting documents',
                multiple: true,
                enabled: !widget.disabled,
              ),
            ],
          ),
        );
      }
      if (section == 'selection controls') {
        return AppCard(
          title: 'Native selection controls',
          child: Column(
            children: [
              CheckboxListTile(
                contentPadding: EdgeInsets.zero,
                title: const Text('Require password change'),
                value: checked,
                onChanged: widget.disabled
                    ? null
                    : (value) => setState(() => checked = value ?? false),
              ),
              SwitchListTile(
                contentPadding: EdgeInsets.zero,
                title: const Text('Privacy mode'),
                value: checked,
                onChanged: widget.disabled
                    ? null
                    : (value) => setState(() => checked = value),
              ),
              SegmentedButton<String>(
                segments: const [
                  ButtonSegment(value: 'Cash loan', label: Text('Cash')),
                  ButtonSegment(value: 'Item loan', label: Text('Item')),
                ],
                selected: {selected},
                onSelectionChanged: widget.disabled
                    ? null
                    : (value) => setState(() => selected = value.first),
              ),
            ],
          ),
        );
      }
      if (section == 'badges' || section == 'data display') {
        return AppCard(
          title: 'Separate status namespaces',
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              for (final namespace in appStatusRegistry.entries)
                Padding(
                  padding: const EdgeInsets.only(bottom: AppTokens.spacingS4),
                  child: Wrap(
                    spacing: AppTokens.spacingS2,
                    runSpacing: AppTokens.spacingS2,
                    children: namespace.value.values
                        .map((status) => AppStatusBadge(status: status))
                        .toList(),
                  ),
                ),
            ],
          ),
        );
      }
      if (section == 'dialogs' ||
          section == 'approval screen' ||
          section == 'loan approval') {
        return AppCard(
          title: 'Confirmation dialog',
          child: AppButton(
            label: 'Preview demo approval',
            leadingIcon: AppIcons.success,
            onPressed: () async {
              final result = await showAppConfirmation(
                context,
                title: 'Approve demonstration application?',
                description:
                    'Fictional customer · ${loan.id}. No real lending decision occurs.',
                confirmLabel: 'Confirm demo approval',
              );
              if (result == true && mounted) completed();
            },
          ),
        );
      }
      if (section == 'sheets') {
        return AppCard(
          title: 'Native bottom sheet',
          child: AppButton(
            label: 'Open filter sheet',
            variant: AppButtonVariant.outline,
            leadingIcon: AppIcons.filter,
            onPressed: () => showModalBottomSheet<void>(
              context: context,
              useSafeArea: true,
              isScrollControlled: true,
              builder: (context) => StatefulBuilder(
                builder: (context, updateSheet) => Padding(
                  padding: EdgeInsets.fromLTRB(
                    AppTokens.spacingS6,
                    AppTokens.spacingS6,
                    AppTokens.spacingS6,
                    AppTokens.spacingS6 +
                        MediaQuery.viewInsetsOf(context).bottom,
                  ),
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      Text(
                        'Filter preview',
                        style: Theme.of(context).textTheme.titleLarge,
                      ),
                      const SizedBox(height: AppTokens.spacingS4),
                      AppSelect(
                        label: 'Loan type',
                        value: sheetLoanType,
                        options: const [
                          'All loans',
                          'Cash loans',
                          'Item loans',
                        ],
                        onChanged: (value) =>
                            updateSheet(() => sheetLoanType = value),
                      ),
                      const SizedBox(height: AppTokens.spacingS4),
                      AppButton(
                        label: 'Apply demo filters',
                        onPressed: () {
                          Navigator.pop(context);
                          completed();
                        },
                      ),
                    ],
                  ),
                ),
              ),
            ),
          ),
        );
      }
      if (section == 'skeleton') {
        return Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            AppButton(
              label: skeletonActive ? 'Finish loading' : 'Start loading',
              onPressed: widget.disabled || widget.loading
                  ? null
                  : () => setState(() => skeletonActive = !skeletonActive),
            ),
            const SizedBox(height: AppTokens.spacingS4),
            if (skeletonActive || widget.loading)
              const AppPageSkeleton(
                label: 'Loading demonstration page',
                scrollable: false,
              )
            else
              const Text('Demonstration page ready.'),
          ],
        );
      }
      if (section == 'top loader') {
        return Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          mainAxisSize: MainAxisSize.min,
          children: [
            if (topLoaderActive || widget.loading)
              const AppTopLoader(label: 'Loading demonstration page'),
            const SizedBox(height: AppTokens.spacingS4),
            Text(
              topLoaderActive || widget.loading
                  ? 'Loading demonstration page…'
                  : 'Demonstration page ready.',
            ),
            const SizedBox(height: AppTokens.spacingS4),
            AppButton(
              label: topLoaderActive ? 'Finish loading' : 'Start loading',
              onPressed: widget.disabled || widget.loading
                  ? null
                  : () => setState(() => topLoaderActive = !topLoaderActive),
            ),
          ],
        );
      }
      if (section == 'select') {
        return AppSelect(
          label: 'Payment method',
          value: selectValue,
          options: const ['Cash', 'Bank Transfer', 'GCash', 'Maya'],
          description: widget.loading
              ? 'Loading payment methods…'
              : 'Choose how this demonstration payment was received.',
          error: widget.error
              ? 'Choose a payment method before continuing.'
              : null,
          onChanged: widget.disabled || widget.loading
              ? null
              : (value) => setState(() => selectValue = value),
        );
      }
      if (section == 'feedback') {
        return AppStatePanel(
          title: widget.error
              ? 'Unable to load customer information'
              : widget.loading
              ? 'Loading demonstration data'
              : 'No applications yet',
          description: 'This is a simulated interface state.',
          icon: widget.error ? AppIcons.error : AppIcons.document,
          liveRegion: true,
          action: AppButton(label: 'Try again', onPressed: completed),
        );
      }
      if (section == 'charts' ||
          section == 'reports' ||
          section == 'collection monitoring') {
        final series = demoCollectionSeries(snapshot);
        return Column(
          children: [
            AppSelect(
              label: 'Chart type',
              value: chart,
              options: AppChartKind.values.map((kind) => kind.name).toList(),
              onChanged: (value) => setState(() => chart = value),
            ),
            const SizedBox(height: AppTokens.spacingS4),
            AppChart(
              title: 'Collections vs expected',
              data: series,
              kind: AppChartKind.values.byName(chart),
            ),
          ],
        );
      }
      if (section == 'customer selector' || section == 'product selector') {
        return AppCard(
          title: widget.section,
          child: AppCombobox(
            label: section == 'customer selector' ? 'Customer' : 'Product',
            value: section == 'customer selector'
                ? (selectedCustomer ?? customer.name)
                : (selectedProduct ?? snapshot.products.first.name),
            options: section == 'customer selector'
                ? snapshot.customers.map((c) => c.name).toList()
                : snapshot.products.map((p) => p.name).toList(),
            enabled: !widget.disabled,
            onSelected: (value) => setState(() {
              if (section == 'customer selector') {
                selectedCustomer = value;
              } else {
                selectedProduct = value;
              }
            }),
          ),
        );
      }
      if (section == 'approval timeline' || section == 'transaction details') {
        return AppCard(
          title: 'Approval history',
          child: AppApprovalTimeline(
            events: loan.history
                .map(
                  (event) => AppTimelineEvent(
                    title: event.action,
                    subtitle: '${demoDate(event.date)} · ${event.actor}',
                    remarks: event.remarks,
                  ),
                )
                .toList(),
          ),
        );
      }
      if (section == 'data tables' ||
          section == 'payment schedule' ||
          section == 'payment allocation' ||
          section == 'master list') {
        final entries = loan.schedule
            .where(
              (entry) => '${entry.number} ${entry.dueDate}'.contains(search),
            )
            .toList();
        final shown = entries.skip(page * 2).take(2);
        return Column(
          children: [
            AppInput(
              label: 'Search installments',
              onChanged: (value) => setState(() {
                search = value;
                page = 0;
              }),
            ),
            const SizedBox(height: AppTokens.spacingS4),
            AppPaymentSchedule(
              entries: shown
                  .map(
                    (entry) => AppScheduleEntry(
                      reference: loan.id,
                      number: entry.number,
                      dueDate: demoDate(entry.dueDate),
                      amount: entry.amount,
                      paid: snapshot.paidFor(entry.id),
                      status: installmentStatus(snapshot, entry),
                    ),
                  )
                  .toList(),
            ),
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                IconButton(
                  tooltip: 'Previous page',
                  onPressed: page > 0 ? () => setState(() => page--) : null,
                  icon: const Icon(AppIcons.back),
                ),
                Text('Page ${page + 1}'),
                IconButton(
                  tooltip: 'Next page',
                  onPressed: (page + 1) * 2 < entries.length
                      ? () => setState(() => page++)
                      : null,
                  icon: const Icon(AppIcons.next),
                ),
              ],
            ),
          ],
        );
      }
      if (section == 'financial summary') {
        return AppCard(
          title: 'Financial summary',
          child: AppFinancialSummary(
            rows: [
              (label: 'Principal', value: loan.principal),
              (label: 'Interest · 3% per term', value: loan.interest),
              (label: 'Total payable', value: loan.totalPayable),
            ],
          ),
        );
      }
      if (section == 'tabs' || section == 'navigation') {
        return AppCard(
          title: 'Navigation pattern',
          child: Wrap(
            spacing: AppTokens.spacingS2,
            runSpacing: AppTokens.spacingS2,
            children: [
              for (final item in ['Overview', 'Schedule', 'History'])
                ChoiceChip(
                  label: Text(item),
                  selected: tabChoice == item,
                  onSelected: (_) => setState(() => tabChoice = item),
                ),
            ],
          ),
        );
      }
      if (section == 'customer card' || section == 'customer profile') {
        return AppCard(
          title: customer.name,
          description: customer.id,
          child: AppFinancialSummary(
            rows: [
              (label: 'Credit limit', value: customer.creditLimit),
              (label: 'Outstanding', value: snapshot.balanceFor(customer.id)),
            ],
          ),
        );
      }
      if (section == 'kpi card' ||
          section == 'dashboard' ||
          section == 'mobile dashboard' ||
          section == 'mobile application') {
        return AppBalanceCard(
          balance: snapshot.balanceFor(customer.id),
          paid: snapshot.totalPaidFor(customer.id),
          activeLoans: snapshot.loansFor(customer.id).length,
          masked: !checked,
          onToggleMask: () => setState(() => checked = !checked),
        );
      }
      if (section == 'transaction header') {
        return AppCard(
          title: loan.id,
          description: customer.name,
          trailing: AppStatusBadge(
            status: appStatus('approval', loan.approvalStatus),
          ),
          child: Wrap(
            spacing: AppTokens.spacingS2,
            children: [
              AppButton(label: 'Save demo draft', onPressed: completed),
              AppButton(
                label: 'Back to list',
                variant: AppButtonVariant.outline,
                onPressed: completed,
              ),
            ],
          ),
        );
      }
      return AppLoanCard(
        reference: loan.id,
        title: '${loan.type} loan',
        status: appStatus('loan', loan.loanStatus!),
        totalPayable: loan.totalPayable,
        remaining: snapshot.loanBalance(loan),
        onTap: completed,
      );
    },
  );
}

List<AppChartDatum> demoCollectionSeries(DemoSnapshot snapshot) => [
  for (var month = 7; month <= 12; month++)
    AppChartDatum(
      ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][month - 7],
      snapshot.loans
              .where((loan) => loan.loanStatus != null)
              .expand((loan) => loan.schedule)
              .where(
                (installment) => installment.dueDate.startsWith(
                  '2026-${month.toString().padLeft(2, '0')}',
                ),
              )
              .fold<int>(0, (sum, installment) => sum + installment.amount) /
          100,
      snapshot.payments
              .where(
                (payment) =>
                    payment.status == 'Posted' &&
                    payment.date.startsWith(
                      '2026-${month.toString().padLeft(2, '0')}',
                    ),
              )
              .fold<int>(
                0,
                (sum, payment) =>
                    sum +
                    payment.allocations.fold<int>(
                      0,
                      (subtotal, allocation) => subtotal + allocation.amount,
                    ),
              ) /
          100,
    ),
];
