import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:lendflow_ui/app_ui.dart';

import '../../../../app/demo_preferences.dart';
import '../providers/demo_providers.dart';
import '../widgets/demo_widgets.dart';

class DemoLoginPage extends ConsumerStatefulWidget {
  const DemoLoginPage({super.key, this.passwordChange = false});
  final bool passwordChange;
  @override
  ConsumerState<DemoLoginPage> createState() => _DemoLoginPageState();
}

class _DemoLoginPageState extends ConsumerState<DemoLoginPage> {
  final formKey = GlobalKey<FormState>();
  final username = TextEditingController(text: 'demo.amara');
  final password = TextEditingController(text: 'DemoOnly123!');
  final confirmation = TextEditingController();
  bool visible = false, loading = false;
  String scenario = 'Default', error = '';
  @override
  void initState() {
    super.initState();
    if (widget.passwordChange) password.clear();
  }

  @override
  void dispose() {
    username.dispose();
    password.dispose();
    confirmation.dispose();
    super.dispose();
  }

  Future<void> submit() async {
    if (!formKey.currentState!.validate()) return;
    setState(() {
      loading = true;
      error = '';
    });
    await Future<void>.delayed(const Duration(milliseconds: 450));
    if (!mounted) return;
    setState(() => loading = false);
    if (widget.passwordChange) {
      ref.read(demoSessionProvider.notifier).completePasswordChange();
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text(
            'Demo password-change flow completed. No real credentials were changed.',
          ),
        ),
      );
      context.go('/home');
      return;
    }
    if (scenario == 'Invalid credentials' ||
        username.text != 'demo.amara' ||
        password.text != 'DemoOnly123!') {
      setState(
        () => error = 'The demonstration username or password is incorrect.',
      );
      return;
    }
    if (scenario == 'Account disabled') {
      setState(
        () => error =
            'This demonstration account is disabled. Contact your administrator.',
      );
      return;
    }
    if (scenario == 'Session expired') {
      setState(
        () => error =
            'Your demo session expired. Choose Default and sign in again.',
      );
      return;
    }
    ref
        .read(demoSessionProvider.notifier)
        .signIn(requiresPasswordChange: scenario == 'First login');
    context.go(scenario == 'First login' ? '/password-change' : '/home');
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    body: SafeArea(
      child: DemoPageBody(
        child: Center(
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 420),
            child: Form(
              key: formKey,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  const SizedBox(height: AppTokens.spacingS10),
                  Align(
                    alignment: AlignmentDirectional.centerStart,
                    child: Container(
                      padding: const EdgeInsets.all(AppTokens.spacingS3),
                      decoration: BoxDecoration(
                        color: Theme.of(context).colorScheme.primary,
                        borderRadius: BorderRadius.circular(
                          AppTokens.radiusCard,
                        ),
                      ),
                      child: Icon(
                        AppIcons.brand,
                        color: Theme.of(context).colorScheme.onPrimary,
                        size: AppTokens.iconXl,
                      ),
                    ),
                  ),
                  const SizedBox(height: AppTokens.spacingS6),
                  Text(
                    'LendFlow',
                    style: Theme.of(context).textTheme.headlineSmall,
                  ),
                  const SizedBox(height: AppTokens.spacingS2),
                  Text(
                    widget.passwordChange
                        ? 'Set your demo password'
                        : 'A clearer view of your financial journey.',
                    style: Theme.of(context).textTheme.bodyLarge?.copyWith(
                      color: Theme.of(context).colorScheme.onSurfaceVariant,
                    ),
                  ),
                  const SizedBox(height: AppTokens.spacingS6),
                  const DemoNotice(
                    text:
                        'Interactive prototype. Use fictional credentials only. No authentication service is connected.',
                  ),
                  const SizedBox(height: AppTokens.spacingS6),
                  if (!widget.passwordChange) ...[
                    AppInput(
                      label: 'Username',
                      controller: username,
                      required: true,
                      validator: (value) =>
                          value == null || value.trim().isEmpty
                          ? 'Username is required.'
                          : null,
                    ),
                    const SizedBox(height: AppTokens.spacingS4),
                  ],
                  AppInput(
                    label: widget.passwordChange
                        ? 'New demo password'
                        : 'Password',
                    controller: password,
                    required: true,
                    obscureText: !visible,
                    validator: (value) => value == null || value.isEmpty
                        ? 'Password is required.'
                        : widget.passwordChange && value.length < 8
                        ? 'Use at least 8 characters.'
                        : null,
                    suffix: IconButton(
                      tooltip: visible ? 'Hide password' : 'Show password',
                      icon: Icon(visible ? AppIcons.eyeOff : AppIcons.eye),
                      onPressed: () => setState(() => visible = !visible),
                    ),
                  ),
                  if (widget.passwordChange) ...[
                    const SizedBox(height: AppTokens.spacingS4),
                    AppInput(
                      label: 'Confirm demo password',
                      controller: confirmation,
                      obscureText: !visible,
                      required: true,
                      validator: (value) => value != password.text
                          ? 'The demo passwords must match.'
                          : null,
                    ),
                    const SizedBox(height: AppTokens.spacingS3),
                    const Text(
                      'Use at least 8 characters. Paste and password managers are supported.',
                    ),
                  ] else ...[
                    const SizedBox(height: AppTokens.spacingS4),
                    AppSelect(
                      label: 'Preview sign-in state',
                      value: scenario,
                      options: const [
                        'Default',
                        'Invalid credentials',
                        'Account disabled',
                        'Session expired',
                        'First login',
                      ],
                      onChanged: (value) => setState(() {
                        scenario = value;
                        error = '';
                      }),
                    ),
                  ],
                  if (error.isNotEmpty) ...[
                    const SizedBox(height: AppTokens.spacingS4),
                    Semantics(
                      liveRegion: true,
                      child: Text(
                        error,
                        style: TextStyle(
                          color: Theme.of(context).colorScheme.error,
                        ),
                      ),
                    ),
                  ],
                  const SizedBox(height: AppTokens.spacingS6),
                  AppButton(
                    label: widget.passwordChange
                        ? 'Complete demo password change'
                        : 'Sign in to demo',
                    loading: loading,
                    fullWidth: true,
                    onPressed: submit,
                  ),
                  const SizedBox(height: AppTokens.spacingS3),
                  AppButton(
                    label: 'Contact administrator',
                    variant: AppButtonVariant.link,
                    fullWidth: true,
                    onPressed: () => showAppConfirmation(
                      context,
                      title: 'Administrator support preview',
                      description:
                          'In production, contact the administrator who enrolled your account. This prototype sends no messages.',
                      confirmLabel: 'Close preview',
                    ),
                  ),
                  if (!widget.passwordChange)
                    const Text(
                      'Demo: demo.amara / DemoOnly123!',
                      textAlign: TextAlign.center,
                      style: TextStyle(fontSize: AppTokens.typeCaptionSize),
                    ),
                  const SizedBox(height: AppTokens.spacingS4),
                  TextButton(
                    onPressed: () => context.go('/design-system'),
                    child: const Text('Explore the design system'),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    ),
  );
}

class DemoProfilePage extends ConsumerWidget {
  const DemoProfilePage({super.key});
  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final preferences = ref.watch(demoPreferencesProvider);
    return DemoDataView(
      builder: (context, snapshot, customer) => Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Text(
            'Your profile',
            style: Theme.of(context).textTheme.headlineSmall,
          ),
          const SizedBox(height: AppTokens.spacingS6),
          AppCard(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    CircleAvatar(
                      radius: AppTokens.spacingS6,
                      backgroundColor: Theme.of(
                        context,
                      ).colorScheme.surfaceContainerHighest,
                      child: Text(
                        customer.name
                            .split(' ')
                            .map((n) => n[0])
                            .take(2)
                            .join(),
                      ),
                    ),
                    const SizedBox(width: AppTokens.spacingS4),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            customer.name,
                            style: Theme.of(context).textTheme.titleMedium,
                          ),
                          Text(
                            customer.id,
                            style: Theme.of(context).textTheme.bodySmall,
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: AppTokens.spacingS4),
                Text(customer.mobile),
                const SizedBox(height: AppTokens.spacingS2),
                Text(customer.email),
                const SizedBox(height: AppTokens.spacingS3),
                AppStatusBadge(
                  status: appStatus('account', customer.accountStatus),
                ),
              ],
            ),
          ),
          const DemoSectionHeading(title: 'Preferences'),
          AppCard(
            compact: true,
            child: Column(
              children: [
                ListTile(
                  contentPadding: EdgeInsets.zero,
                  leading: const Icon(AppIcons.security),
                  title: const Text('Change password preview'),
                  trailing: const Icon(AppIcons.next),
                  onTap: () => context.push('/change-password'),
                ),
                const Divider(),
                AppSelect(
                  label: 'Theme preference',
                  value: preferences.theme.name,
                  options: ThemeMode.values.map((mode) => mode.name).toList(),
                  onChanged: (value) => ref
                      .read(demoPreferencesProvider.notifier)
                      .setTheme(ThemeMode.values.byName(value)),
                ),
                const SizedBox(height: AppTokens.spacingS3),
                SwitchListTile(
                  contentPadding: EdgeInsets.zero,
                  title: const Text('Privacy mode'),
                  subtitle: const Text('Mask balances and payment amounts'),
                  value: preferences.masked,
                  onChanged: (value) => ref
                      .read(demoPreferencesProvider.notifier)
                      .setMasked(value),
                ),
                SwitchListTile(
                  contentPadding: EdgeInsets.zero,
                  title: const Text('Demo notifications'),
                  subtitle: const Text(
                    'Preview preference only; no messages are sent',
                  ),
                  value: preferences.notifications,
                  onChanged: (value) => ref
                      .read(demoPreferencesProvider.notifier)
                      .setNotifications(value),
                ),
              ],
            ),
          ),
          const DemoSectionHeading(title: 'More'),
          AppCard(
            compact: true,
            child: Column(
              children: [
                ListTile(
                  contentPadding: EdgeInsets.zero,
                  leading: const Icon(AppIcons.document),
                  title: const Text('Statement of account'),
                  trailing: const Icon(AppIcons.next),
                  onTap: () => context.push('/statement'),
                ),
                ListTile(
                  contentPadding: EdgeInsets.zero,
                  leading: const Icon(AppIcons.studio),
                  title: const Text('Design system studio'),
                  trailing: const Icon(AppIcons.next),
                  onTap: () => context.go('/design-system'),
                ),
                ListTile(
                  contentPadding: EdgeInsets.zero,
                  leading: const Icon(AppIcons.help),
                  title: const Text('Help and support'),
                  trailing: const Icon(AppIcons.next),
                  onTap: () => context.push('/help'),
                ),
                ListTile(
                  contentPadding: EdgeInsets.zero,
                  leading: const Icon(AppIcons.filter),
                  title: const Text('Preview screen states'),
                  trailing: const Icon(AppIcons.next),
                  onTap: () => showModalBottomSheet<void>(
                    context: context,
                    useSafeArea: true,
                    builder: (context) => ListView(
                      shrinkWrap: true,
                      children: [
                        const Padding(
                          padding: EdgeInsets.all(AppTokens.spacingS4),
                          child: Text('Simulate a customer screen state'),
                        ),
                        ...DemoViewState.values.map(
                          (mode) => ListTile(
                            title: Text(mode.name),
                            onTap: () {
                              ref.read(demoViewProvider.notifier).set(mode);
                              Navigator.pop(context);
                            },
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
                ListTile(
                  contentPadding: EdgeInsets.zero,
                  leading: const Icon(AppIcons.retry),
                  title: const Text('Reset demo data'),
                  onTap: () {
                    ref.invalidate(demoSnapshotProvider);
                    ref
                        .read(demoViewProvider.notifier)
                        .set(DemoViewState.ready);
                    ScaffoldMessenger.of(context).showSnackBar(
                      const SnackBar(
                        content: Text('Demonstration data reset.'),
                      ),
                    );
                  },
                ),
                ListTile(
                  contentPadding: EdgeInsets.zero,
                  leading: const Icon(AppIcons.logout),
                  title: const Text('Log out of demo'),
                  onTap: () async {
                    final confirmed = await showAppConfirmation(
                      context,
                      title: 'Leave the demonstration account?',
                      description: 'This closes the simulated session only.',
                      confirmLabel: 'Log out of demo',
                    );
                    if (confirmed == true && context.mounted) {
                      ref.read(demoSessionProvider.notifier).logout();
                      context.go('/login');
                    }
                  },
                ),
              ],
            ),
          ),
          const SizedBox(height: AppTokens.spacingS6),
          const DemoNotice(),
        ],
      ),
    );
  }
}

class DemoStatementPage extends ConsumerWidget {
  const DemoStatementPage({super.key, this.scheduleOnly = false});
  final bool scheduleOnly;
  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final masked = ref.watch(demoPreferencesProvider).masked;
    return DemoDataView(
      builder: (context, snapshot, customer) => Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Text(
            scheduleOnly ? 'Payment schedule' : 'Statement of account',
            style: Theme.of(context).textTheme.headlineSmall,
          ),
          const SizedBox(height: AppTokens.spacingS2),
          Text(
            'As of ${demoDate(snapshot.asOf)} · ${customer.name}',
            style: TextStyle(
              color: Theme.of(context).colorScheme.onSurfaceVariant,
            ),
          ),
          const SizedBox(height: AppTokens.spacingS6),
          if (!scheduleOnly) ...[
            AppCard(
              title: 'Account summary',
              child: AppFinancialSummary(
                masked: masked,
                rows: [
                  (label: 'Credit limit', value: customer.creditLimit),
                  (
                    label: 'Outstanding balance',
                    value: snapshot.balanceFor(customer.id),
                  ),
                  (
                    label: 'Total paid',
                    value: snapshot.totalPaidFor(customer.id),
                  ),
                ],
              ),
            ),
            const SizedBox(height: AppTokens.spacingS6),
          ],
          AppPaymentSchedule(
            masked: masked,
            entries: [
              for (final loan in snapshot.loansFor(customer.id))
                for (final installment in loan.schedule)
                  AppScheduleEntry(
                    reference: loan.id,
                    number: installment.number,
                    dueDate:
                        '${demoDate(installment.dueDate)} · ${loan.type} loan',
                    amount: installment.amount,
                    paid: snapshot.paidFor(installment.id),
                    status: installmentStatus(snapshot, installment),
                  ),
            ],
          ),
          const SizedBox(height: AppTokens.spacingS4),
          const DemoNotice(),
        ],
      ),
    );
  }
}

class DemoNotificationsPage extends ConsumerStatefulWidget {
  const DemoNotificationsPage({super.key});
  @override
  ConsumerState<DemoNotificationsPage> createState() =>
      _DemoNotificationsPageState();
}

class _DemoNotificationsPageState extends ConsumerState<DemoNotificationsPage> {
  final read = <String>{};
  @override
  Widget build(BuildContext context) => DemoDataView(
    builder: (context, snapshot, customer) => Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Text('Notifications', style: Theme.of(context).textTheme.headlineSmall),
        const SizedBox(height: AppTokens.spacingS4),
        ...snapshot.notifications.map(
          (notification) => Padding(
            padding: const EdgeInsets.only(bottom: AppTokens.spacingS3),
            child: AppCard(
              compact: true,
              title: notification.title,
              description: demoDate(notification.date),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(notification.description),
                  TextButton(
                    onPressed: () => setState(() => read.add(notification.id)),
                    child: Text(
                      read.contains(notification.id) ? 'Read' : 'Mark as read',
                    ),
                  ),
                ],
              ),
            ),
          ),
        ),
        const DemoNotice(
          text:
              'Fictional notifications. No push delivery, SMS or email service is connected.',
        ),
      ],
    ),
  );
}

class DemoHelpPage extends StatelessWidget {
  const DemoHelpPage({super.key});
  @override
  Widget build(BuildContext context) => const DemoPageBody(
    child: AppStatePanel(
      title: 'Here to help',
      description:
          'This prototype is for UI review. In production, contact the administrator who enrolled your account. No support request is sent from this screen.',
      icon: AppIcons.help,
    ),
  );
}
