import 'package:flutter/material.dart';
import 'package:intl/intl.dart';

int? parseAppCentavos(String value) {
  final normalized = value
      .trim()
      .replaceFirst(RegExp(r'^PHP\s*', caseSensitive: false), '')
      .replaceAll('₱', '')
      .replaceAll(',', '')
      .trim();
  if (!RegExp(r'^\d+(\.\d{0,2})?$').hasMatch(normalized)) return null;
  final parts = normalized.split('.');
  final amount =
      BigInt.parse(parts.first) * BigInt.from(100) +
      BigInt.parse((parts.length == 1 ? '' : parts.last).padRight(2, '0'));
  return amount <= BigInt.from(9007199254740991) ? amount.toInt() : null;
}

class AppCurrencyInput extends StatefulWidget {
  const AppCurrencyInput({
    super.key,
    required this.label,
    required this.valueMinor,
    required this.onValueChanged,
    this.enabled = true,
    this.readOnly = false,
    this.error,
    this.helper,
    this.minMinor = 0,
    this.maxMinor = 9007199254740991,
  });
  final String label;
  final int? valueMinor;
  final ValueChanged<int?> onValueChanged;
  final bool enabled, readOnly;
  final String? error, helper;
  final int minMinor, maxMinor;
  @override
  State<AppCurrencyInput> createState() => _AppCurrencyInputState();
}

class _AppCurrencyInputState extends State<AppCurrencyInput> {
  final focus = FocusNode();
  late final controller = TextEditingController(
    text: formatted(widget.valueMinor),
  );
  String? localError;
  String formatted(int? value) => value == null
      ? ''
      : NumberFormat('#,##0.00', 'en_PH').format(value / 100);
  @override
  void initState() {
    super.initState();
    focus.addListener(onFocus);
  }

  void onFocus() {
    if (focus.hasFocus && !widget.readOnly) {
      controller.text = controller.text.replaceAll(',', '').trim();
      controller.selection = TextSelection.collapsed(
        offset: controller.text.length,
      );
    } else if (!focus.hasFocus && localError == null) {
      controller.text = formatted(widget.valueMinor);
    }
  }

  @override
  void didUpdateWidget(covariant AppCurrencyInput oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (!focus.hasFocus && oldWidget.valueMinor != widget.valueMinor) {
      controller.text = formatted(widget.valueMinor);
    }
  }

  @override
  void dispose() {
    focus.removeListener(onFocus);
    focus.dispose();
    controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => TextFormField(
    controller: controller,
    focusNode: focus,
    enabled: widget.enabled,
    readOnly: widget.readOnly,
    keyboardType: const TextInputType.numberWithOptions(decimal: true),
    decoration: InputDecoration(
      labelText: widget.label,
      prefixText: '₱ ',
      helperText: widget.helper,
      errorText: widget.error ?? localError,
      errorMaxLines: 3,
    ),
    onChanged: (value) {
      final parsed = parseAppCentavos(value);
      setState(
        () => localError =
            value.isEmpty ||
                (parsed != null &&
                    parsed >= widget.minMinor &&
                    parsed <= widget.maxMinor)
            ? null
            : 'Enter an amount in range with up to two decimal places.',
      );
      widget.onValueChanged(localError == null ? parsed : null);
    },
  );
}
