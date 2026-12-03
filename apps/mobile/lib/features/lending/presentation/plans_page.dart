import 'dart:convert';
import 'dart:math';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:lendflow_ui/app_ui.dart';
import '../composition.dart';
import '../domain/lending_repository.dart';
import 'lending_providers.dart';

String _requestId() {
  final random = Random.secure();
  String hex(int count) =>
      List.generate(count, (_) => random.nextInt(16).toRadixString(16)).join();
  return '${hex(8)}-${hex(4)}-4${hex(3)}-${(8 + random.nextInt(4)).toRadixString(16)}${hex(3)}-${hex(12)}';
}

class LivePlansPage extends ConsumerWidget {
  const LivePlansPage({super.key});
  @override
  Widget build(BuildContext context, WidgetRef ref) => Scaffold(
    appBar: AppBar(
      title: const Text('Interest & Payment Terms'),
      actions: [
        IconButton(
          tooltip: 'Refresh plans',
          onPressed: () => ref.invalidate(lendingWorkspaceProvider),
          icon: const Icon(AppIcons.retry),
        ),
      ],
    ),
    body: SafeArea(
      child: ref
          .watch(lendingWorkspaceProvider)
          .when(
            skipLoadingOnRefresh: false,
            skipLoadingOnReload: false,
            loading: () => const Column(
              children: [
                AppTopLoader(label: 'Loading plans'),
                Expanded(child: AppPageSkeleton(label: 'Loading plans')),
              ],
            ),
            error: (_, _) => AppStatePanel(
              title: 'Unable to load plans',
              description: 'Check your connection and account access.',
              action: AppButton(
                label: 'Retry',
                onPressed: () => ref.invalidate(lendingWorkspaceProvider),
              ),
            ),
            data: (workspace) {
              if (!workspace.isOwner) {
                return const AppStatePanel(
                  title: 'Owner access required',
                  description:
                      'Only the authorized owner can maintain interest and payment terms.',
                );
              }
              void edit(LendingPlan? plan) => showModalBottomSheet<void>(
                context: context,
                isScrollControlled: true,
                useSafeArea: true,
                builder: (context) => PlanEditor(plan: plan),
              );
              return ListView(
                padding: const EdgeInsets.all(AppTokens.spacingS4),
                children: [
                  const Text(
                    'Whole-term interest is divided across daily calendar-day payments. Plan updates do not change existing loans.',
                  ),
                  const SizedBox(height: 16),
                  AppButton(
                    label: 'Add loan plan',
                    onPressed: () => edit(null),
                  ),
                  const SizedBox(height: 16),
                  for (final plan in workspace.plans)
                    Padding(
                      padding: const EdgeInsets.only(bottom: 12),
                      child: AppCard(
                        title: plan.name,
                        description:
                            '${plan.termDays} daily payments · ${plan.active ? 'Active' : 'Inactive'}',
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              plan.interestKind == 'flat_percent'
                                  ? '${plan.interestValue}% for the whole term'
                                  : '${appMoney(plan.interestValue.toInt())} interest for the whole term',
                            ),
                            AppButton(
                              label: 'Edit plan',
                              variant: AppButtonVariant.outline,
                              onPressed: () => edit(plan),
                            ),
                          ],
                        ),
                      ),
                    ),
                ],
              );
            },
          ),
    ),
  );
}

class PlanEditor extends ConsumerStatefulWidget {
  const PlanEditor({super.key, this.plan});
  final LendingPlan? plan;
  @override
  ConsumerState<PlanEditor> createState() => _PlanEditorState();
}

class _PlanEditorState extends ConsumerState<PlanEditor> {
  final form = GlobalKey<FormState>();
  late final name = TextEditingController(text: widget.plan?.name ?? ''),
      days = TextEditingController(text: '${widget.plan?.termDays ?? 45}'),
      rate = TextEditingController(
        text: widget.plan?.interestValue.toString() ?? '',
      );
  late String kind = widget.plan?.interestKind ?? 'flat_percent';
  late bool active = widget.plan?.active ?? true;
  int? fixed;
  bool busy = false;
  String? error, signature, key;
  @override
  void initState() {
    super.initState();
    fixed = widget.plan?.interestKind == 'fixed_amount'
        ? widget.plan!.interestValue.toInt()
        : 0;
  }

  @override
  void dispose() {
    name.dispose();
    days.dispose();
    rate.dispose();
    super.dispose();
  }

  Future<void> save() async {
    if (busy || !form.currentState!.validate()) return;
    final value = kind == 'fixed_amount' ? fixed : num.tryParse(rate.text);
    if (value == null) {
      setState(() => error = 'Enter a valid interest value.');
      return;
    }
    final payload = <String, dynamic>{
      if (widget.plan != null) 'id': widget.plan!.id,
      if (widget.plan != null) 'version': widget.plan!.version,
      'name': name.text.trim(),
      'interestKind': kind,
      'interestValue': value,
      'termDays': int.parse(days.text),
      'active': active,
    };
    final current = jsonEncode(payload);
    if (signature != current) {
      signature = current;
      key = _requestId();
    }
    setState(() {
      busy = true;
      error = null;
    });
    try {
      final repository = ref.read(lendingRepositoryProvider);
      if (repository == null) {
        throw const LendingFailure('Supabase configuration is required.');
      }
      await repository.execute('plan.save', payload, key!);
      ref.invalidate(lendingWorkspaceProvider);
      if (mounted) Navigator.pop(context);
    } on LendingFailure catch (failure) {
      if (mounted) setState(() => error = failure.message);
    } catch (_) {
      if (mounted) {
        setState(() => error = 'Unable to save the plan. Please retry.');
      }
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  @override
  Widget build(BuildContext context) => SingleChildScrollView(
    padding: EdgeInsets.fromLTRB(
      16,
      16,
      16,
      16 + MediaQuery.viewInsetsOf(context).bottom,
    ),
    child: Form(
      key: form,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        mainAxisSize: MainAxisSize.min,
        children: [
          Text(
            widget.plan == null ? 'New Loan Plan' : 'Edit Loan Plan',
            style: Theme.of(context).textTheme.titleLarge,
          ),
          const SizedBox(height: 16),
          AppInput(
            label: 'Plan name',
            controller: name,
            enabled: !busy,
            validator: (value) => value == null || value.trim().isEmpty
                ? 'Enter a plan name.'
                : null,
          ),
          const SizedBox(height: 16),
          AppInput(
            label: 'Payment term (calendar days)',
            controller: days,
            enabled: !busy,
            keyboardType: TextInputType.number,
            validator: (value) {
              final count = int.tryParse(value ?? '');
              return count == null || count < 1 || count > 3650
                  ? 'Enter 1 to 3650 days.'
                  : null;
            },
          ),
          const SizedBox(height: 16),
          AppSelect(
            label: 'Whole-term interest basis',
            value: kind,
            options: const ['flat_percent', 'fixed_amount'],
            optionLabels: const {
              'flat_percent': 'Percentage for the whole term',
              'fixed_amount': 'Fixed PHP amount for the whole term',
            },
            onChanged: busy ? null : (value) => setState(() => kind = value),
          ),
          const SizedBox(height: 16),
          if (kind == 'flat_percent')
            AppInput(
              label: 'Interest rate (%) for the whole term',
              controller: rate,
              enabled: !busy,
              keyboardType: const TextInputType.numberWithOptions(
                decimal: true,
              ),
              validator: (value) {
                final number = num.tryParse(value ?? '');
                return number == null || number < 0 || number > 1000
                    ? 'Enter a rate from 0 to 1000.'
                    : null;
              },
            )
          else
            AppCurrencyInput(
              label: 'Whole-term interest amount (PHP)',
              valueMinor: fixed,
              onValueChanged: (value) => setState(() => fixed = value),
              enabled: !busy,
              maxMinor: 1000000000,
            ),
          SwitchListTile(
            title: const Text('Active for new applications'),
            value: active,
            onChanged: busy ? null : (value) => setState(() => active = value),
          ),
          if (error != null)
            Semantics(
              liveRegion: true,
              child: Text(
                error!,
                style: TextStyle(color: Theme.of(context).colorScheme.error),
              ),
            ),
          AppButton(label: 'Save loan plan', loading: busy, onPressed: save),
          const SizedBox(height: 12),
          AppButton(
            label: 'Cancel',
            variant: AppButtonVariant.outline,
            onPressed: busy ? null : () => Navigator.pop(context),
          ),
        ],
      ),
    ),
  );
}
