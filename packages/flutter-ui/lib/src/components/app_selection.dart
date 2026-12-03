import 'package:flutter/material.dart';

import 'app_components.dart';
import '../foundations/app_icons.dart';
import '../foundations/app_tokens.g.dart';

class AppCombobox extends StatelessWidget {
  const AppCombobox({
    super.key,
    required this.label,
    required this.options,
    required this.value,
    required this.onSelected,
    this.enabled = true,
  });
  final String label, value;
  final List<String> options;
  final ValueChanged<String> onSelected;
  final bool enabled;
  @override
  Widget build(BuildContext context) => Autocomplete<String>(
    initialValue: TextEditingValue(text: value),
    optionsBuilder: (text) => options.where(
      (option) => option.toLowerCase().contains(text.text.toLowerCase()),
    ),
    onSelected: onSelected,
    fieldViewBuilder: (context, controller, focus, onSubmit) => TextFormField(
      controller: controller,
      focusNode: focus,
      enabled: enabled,
      decoration: InputDecoration(
        labelText: label,
        suffixIcon: const Icon(AppIcons.search),
      ),
      onFieldSubmitted: (_) => onSubmit(),
    ),
  );
}

class AppMultiSelect extends StatelessWidget {
  const AppMultiSelect({
    super.key,
    required this.label,
    required this.options,
    required this.selected,
    required this.onChanged,
    this.enabled = true,
  });
  final String label;
  final List<String> options;
  final Set<String> selected;
  final ValueChanged<Set<String>> onChanged;
  final bool enabled;
  @override
  Widget build(BuildContext context) => Column(
    crossAxisAlignment: CrossAxisAlignment.start,
    children: [
      Text(label, style: Theme.of(context).textTheme.labelLarge),
      const SizedBox(height: AppTokens.spacingS2),
      Wrap(
        spacing: AppTokens.spacingS2,
        runSpacing: AppTokens.spacingS2,
        children: options
            .map(
              (option) => FilterChip(
                label: Text(option),
                selected: selected.contains(option),
                onSelected: enabled
                    ? (value) {
                        final next = Set<String>.from(selected);
                        if (value) {
                          next.add(option);
                        } else {
                          next.remove(option);
                        }
                        onChanged(next);
                      }
                    : null,
              ),
            )
            .toList(),
      ),
    ],
  );
}

/// Mock attachment selector: deliberately does not access device files or upload.
class AppFileUpload extends StatefulWidget {
  const AppFileUpload({
    super.key,
    required this.label,
    this.multiple = false,
    this.enabled = true,
  });
  final String label;
  final bool multiple, enabled;
  @override
  State<AppFileUpload> createState() => _AppFileUploadState();
}

class _AppFileUploadState extends State<AppFileUpload> {
  final files = <String>[];
  @override
  Widget build(BuildContext context) => AppCard(
    compact: true,
    title: widget.label,
    description: 'Simulated attachments. No files are read or uploaded.',
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        AppButton(
          label: 'Choose demo attachment',
          leadingIcon: AppIcons.document,
          variant: AppButtonVariant.outline,
          onPressed: widget.enabled
              ? () => showModalBottomSheet<void>(
                  context: context,
                  useSafeArea: true,
                  builder: (context) => ListView(
                    shrinkWrap: true,
                    children:
                        ['demo-valid-id.png', 'demo-supporting-document.txt']
                            .map(
                              (name) => ListTile(
                                title: Text(name),
                                onTap: () {
                                  setState(() {
                                    if (!widget.multiple) files.clear();
                                    if (!files.contains(name)) files.add(name);
                                  });
                                  Navigator.pop(context);
                                },
                              ),
                            )
                            .toList(),
                  ),
                )
              : null,
        ),
        for (final file in files)
          ListTile(
            contentPadding: EdgeInsets.zero,
            title: Text(file),
            trailing: IconButton(
              tooltip: 'Remove $file',
              icon: const Icon(AppIcons.close),
              onPressed: () => setState(() => files.remove(file)),
            ),
          ),
      ],
    ),
  );
}
