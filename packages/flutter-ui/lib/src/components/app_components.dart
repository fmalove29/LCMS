import 'package:flutter/material.dart';
import 'package:intl/intl.dart';

import '../foundations/app_icons.dart';
import '../foundations/app_status.g.dart';
import '../foundations/app_tokens.g.dart';
import '../theme/app_semantic_colors.dart';

enum AppButtonVariant { primary, secondary, outline, ghost, destructive, link }

enum AppButtonSize { small, medium, large }

class AppButton extends StatelessWidget {
  const AppButton({
    super.key,
    required this.label,
    this.onPressed,
    this.variant = AppButtonVariant.primary,
    this.size = AppButtonSize.medium,
    this.loading = false,
    this.fullWidth = false,
    this.leadingIcon,
    this.trailingIcon,
  });
  final String label;
  final VoidCallback? onPressed;
  final AppButtonVariant variant;
  final AppButtonSize size;
  final bool loading, fullWidth;
  final IconData? leadingIcon, trailingIcon;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    final foreground = variant == AppButtonVariant.destructive
        ? colors.onError
        : colors.onPrimary;
    final child = Row(
      mainAxisSize: MainAxisSize.min,
      mainAxisAlignment: MainAxisAlignment.center,
      children: [
        if (loading) ...[
          SizedBox(
            width: AppTokens.iconSmall,
            height: AppTokens.iconSmall,
            child: CircularProgressIndicator(
              value: MediaQuery.disableAnimationsOf(context) ? 0.7 : null,
              strokeWidth: 2,
              color:
                  variant == AppButtonVariant.primary ||
                      variant == AppButtonVariant.destructive
                  ? foreground
                  : colors.primary,
              semanticsLabel: 'Processing',
            ),
          ),
          const SizedBox(width: AppTokens.spacingS2),
        ] else if (leadingIcon != null) ...[
          Icon(leadingIcon, size: AppTokens.iconSmall),
          const SizedBox(width: AppTokens.spacingS2),
        ],
        Flexible(child: Text(label, textAlign: TextAlign.center)),
        if (trailingIcon != null) ...[
          const SizedBox(width: AppTokens.spacingS2),
          Icon(trailingIcon, size: AppTokens.iconSmall),
        ],
      ],
    );
    final action = loading ? null : onPressed;
    final style = ButtonStyle(
      minimumSize: WidgetStatePropertyAll(
        Size(
          AppTokens.componentButtonLarge,
          size == AppButtonSize.large
              ? AppTokens.spacingS16
              : AppTokens.componentButtonLarge,
        ),
      ),
      shape: WidgetStatePropertyAll(
        RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(AppTokens.radiusControl),
        ),
      ),
      padding: const WidgetStatePropertyAll(
        EdgeInsets.symmetric(
          horizontal: AppTokens.spacingS4,
          vertical: AppTokens.spacingS3,
        ),
      ),
    );
    final Widget button = switch (variant) {
      AppButtonVariant.primary => FilledButton(
        onPressed: action,
        style: style,
        child: child,
      ),
      AppButtonVariant.secondary => FilledButton.tonal(
        onPressed: action,
        style: style,
        child: child,
      ),
      AppButtonVariant.outline => OutlinedButton(
        onPressed: action,
        style: style,
        child: child,
      ),
      AppButtonVariant.ghost || AppButtonVariant.link => TextButton(
        onPressed: action,
        style: style,
        child: child,
      ),
      AppButtonVariant.destructive => FilledButton(
        onPressed: action,
        style: style.copyWith(
          backgroundColor: WidgetStateProperty.resolveWith(
            (states) =>
                states.contains(WidgetState.disabled) ? null : colors.error,
          ),
          foregroundColor: WidgetStatePropertyAll(colors.onError),
        ),
        child: child,
      ),
    };
    return Semantics(
      liveRegion: loading,
      child: fullWidth
          ? SizedBox(width: double.infinity, child: button)
          : button,
    );
  }
}

class AppInput extends StatelessWidget {
  const AppInput({
    super.key,
    required this.label,
    this.controller,
    this.initialValue,
    this.hint,
    this.helper,
    this.error,
    this.required = false,
    this.enabled = true,
    this.readOnly = false,
    this.obscureText = false,
    this.keyboardType,
    this.onChanged,
    this.validator,
    this.prefix,
    this.suffix,
    this.maxLines = 1,
  });
  final String label;
  final TextEditingController? controller;
  final String? initialValue, hint, helper, error;
  final bool required, enabled, readOnly, obscureText;
  final TextInputType? keyboardType;
  final ValueChanged<String>? onChanged;
  final FormFieldValidator<String>? validator;
  final Widget? prefix, suffix;
  final int maxLines;

  @override
  Widget build(BuildContext context) => TextFormField(
    controller: controller,
    initialValue: controller == null ? initialValue : null,
    enabled: enabled,
    readOnly: readOnly,
    obscureText: obscureText,
    keyboardType: keyboardType,
    onChanged: onChanged,
    validator: validator,
    maxLines: maxLines,
    decoration: InputDecoration(
      labelText: '$label${required ? ' *' : ''}',
      hintText: hint,
      helperText: helper,
      errorText: error,
      prefixIcon: prefix,
      suffixIcon: suffix,
      errorMaxLines: 3,
    ),
  );
}

class AppCard extends StatelessWidget {
  const AppCard({
    super.key,
    this.title,
    this.description,
    this.trailing,
    required this.child,
    this.compact = false,
  });
  final String? title, description;
  final Widget? trailing;
  final Widget child;
  final bool compact;

  @override
  Widget build(BuildContext context) => Card(
    child: Padding(
      padding: EdgeInsets.all(
        compact ? AppTokens.spacingS4 : AppTokens.spacingS6,
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          if (title != null) ...[
            Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Semantics(
                        header: true,
                        child: Text(
                          title!,
                          style: Theme.of(context).textTheme.titleMedium
                              ?.copyWith(fontWeight: FontWeight.w600),
                        ),
                      ),
                      if (description != null) ...[
                        const SizedBox(height: AppTokens.spacingS1),
                        Text(
                          description!,
                          style: Theme.of(context).textTheme.bodySmall
                              ?.copyWith(
                                color: Theme.of(
                                  context,
                                ).colorScheme.onSurfaceVariant,
                              ),
                        ),
                      ],
                    ],
                  ),
                ),
                if (trailing != null) trailing!,
              ],
            ),
            const SizedBox(height: AppTokens.spacingS4),
          ],
          child,
        ],
      ),
    ),
  );
}

enum AppBadgeVariant { soft, outline, solid }

class AppStatusBadge extends StatelessWidget {
  const AppStatusBadge({
    super.key,
    required this.status,
    this.variant = AppBadgeVariant.soft,
    this.withIcon = true,
  });
  final AppStatusSpec status;
  final AppBadgeVariant variant;
  final bool withIcon;

  @override
  Widget build(BuildContext context) {
    final semantic = Theme.of(context).extension<AppSemanticColors>()!;
    final fg = semantic.foregrounds[status.tone]!;
    final bg = semantic.backgrounds[status.tone]!;
    return Semantics(
      label: status.accessibleLabel,
      excludeSemantics: true,
      child: DecoratedBox(
        decoration: BoxDecoration(
          color: variant == AppBadgeVariant.solid
              ? fg
              : variant == AppBadgeVariant.soft
              ? bg
              : null,
          border: variant == AppBadgeVariant.outline
              ? Border.all(color: fg)
              : null,
          borderRadius: BorderRadius.circular(AppTokens.spacingS16),
        ),
        child: Padding(
          padding: const EdgeInsets.symmetric(
            horizontal: AppTokens.spacingS2,
            vertical: AppTokens.spacingS1,
          ),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              if (withIcon) ...[
                Icon(
                  status.tone == 'danger'
                      ? AppIcons.error
                      : status.tone == 'warning'
                      ? AppIcons.calendar
                      : AppIcons.success,
                  size: AppTokens.iconXs,
                  color: variant == AppBadgeVariant.solid ? bg : fg,
                ),
                const SizedBox(width: AppTokens.spacingS1),
              ],
              Flexible(
                child: Text(
                  status.label,
                  style: Theme.of(context).textTheme.labelSmall?.copyWith(
                    color: variant == AppBadgeVariant.solid ? bg : fg,
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

String appMoney(int centavos, {bool masked = false}) => masked
    ? '₱ ••••••'
    : NumberFormat.currency(
        locale: 'en_PH',
        symbol: '₱',
        decimalDigits: 2,
      ).format(centavos / 100);

class AppFinancialAmount extends StatelessWidget {
  const AppFinancialAmount({
    super.key,
    required this.value,
    this.masked = false,
    this.large = false,
    this.color,
  });
  final int value;
  final bool masked, large;
  final Color? color;

  @override
  Widget build(BuildContext context) => Text(
    appMoney(value, masked: masked),
    softWrap: true,
    style:
        (large
                ? Theme.of(context).textTheme.headlineMedium
                : Theme.of(context).textTheme.bodyLarge)
            ?.copyWith(
              fontWeight: FontWeight.w600,
              fontFeatures: const [FontFeature.tabularFigures()],
              color: color,
            ),
  );
}

class AppFinancialSummary extends StatelessWidget {
  const AppFinancialSummary({
    super.key,
    required this.rows,
    this.masked = false,
  });
  final List<({String label, int value})> rows;
  final bool masked;
  @override
  Widget build(BuildContext context) => Column(
    children: [
      for (final row in rows)
        Padding(
          padding: const EdgeInsets.symmetric(vertical: AppTokens.spacingS2),
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Expanded(
                child: Text(
                  row.label,
                  style: TextStyle(
                    color: Theme.of(context).colorScheme.onSurfaceVariant,
                  ),
                ),
              ),
              const SizedBox(width: AppTokens.spacingS4),
              Flexible(
                child: AppFinancialAmount(value: row.value, masked: masked),
              ),
            ],
          ),
        ),
    ],
  );
}

Future<bool?> showAppConfirmation(
  BuildContext context, {
  required String title,
  required String description,
  String confirmLabel = 'Confirm demo action',
  bool destructive = false,
}) => showDialog<bool>(
  context: context,
  builder: (context) => AlertDialog(
    title: Text(title),
    content: Text(description),
    actions: [
      TextButton(
        onPressed: () => Navigator.pop(context, false),
        child: const Text('Cancel'),
      ),
      AppButton(
        label: confirmLabel,
        variant: destructive
            ? AppButtonVariant.destructive
            : AppButtonVariant.primary,
        onPressed: () => Navigator.pop(context, true),
      ),
    ],
  ),
);

class AppSelect extends StatelessWidget {
  const AppSelect({
    super.key,
    required this.label,
    required this.value,
    required this.options,
    this.onChanged,
    this.optionLabels = const {},
    this.description,
    this.error,
  });
  final String label, value;
  final String? description, error;
  final List<String> options;
  final Map<String, String> optionLabels;
  final ValueChanged<String>? onChanged;
  @override
  Widget build(BuildContext context) => DropdownButtonFormField<String>(
    initialValue: value,
    isExpanded: true,
    itemHeight: null,
    selectedItemBuilder: (context) => options
        .map(
          (option) => Align(
            alignment: AlignmentDirectional.centerStart,
            child: Text(
              optionLabels[option] ?? option,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
            ),
          ),
        )
        .toList(),
    decoration: InputDecoration(
      labelText: label,
      helperText: description,
      errorText: error,
    ),
    items: options
        .map(
          (option) => DropdownMenuItem(
            value: option,
            child: Text(optionLabels[option] ?? option),
          ),
        )
        .toList(),
    onChanged: onChanged == null
        ? null
        : (value) {
            if (value != null) onChanged!(value);
          },
  );
}
