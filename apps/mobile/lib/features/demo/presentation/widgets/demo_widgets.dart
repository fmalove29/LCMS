import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:lendflow_ui/app_ui.dart';

import '../../domain/demo_models.dart';
import '../providers/demo_providers.dart';

String demoDate(String value) {
  final date = DateTime.parse(value.substring(0, 10));
  const months = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
  ];
  return '${date.day} ${months[date.month - 1]} ${date.year}';
}

class DemoDataView extends ConsumerWidget {
  const DemoDataView({super.key, required this.builder});
  final Widget Function(
    BuildContext context,
    DemoSnapshot snapshot,
    DemoCustomer customer,
  )
  builder;
  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final mode = ref.watch(demoViewProvider),
        async = ref.watch(demoSnapshotProvider),
        session = ref.watch(demoSessionProvider);
    void retry() {
      ref.read(demoViewProvider.notifier).set(DemoViewState.ready);
      ref.invalidate(demoSnapshotProvider);
    }

    if (mode == DemoViewState.error || mode == DemoViewState.permission) {
      return DemoPageBody(
        child: AppStatePanel(
          title: mode == DemoViewState.permission
              ? 'Permission preview'
              : 'Unable to load your demonstration account',
          description:
              'This is a simulated state. Retry to restore the prototype.',
          icon: AppIcons.error,
          liveRegion: true,
          action: AppButton(label: 'Try again', onPressed: retry),
        ),
      );
    }
    if (mode == DemoViewState.loading) {
      return const DemoPageBody(
        child: AppPageSkeleton(
          label: 'Loading your demonstration account',
          scrollable: false,
        ),
      );
    }
    return async.when(
      loading: () => const DemoPageBody(
        child: AppPageSkeleton(label: 'Loading LendFlow', scrollable: false),
      ),
      error: (_, _) => DemoPageBody(
        child: AppStatePanel(
          title: 'Unable to load demonstration data',
          description: 'Please try again.',
          action: AppButton(label: 'Try again', onPressed: retry),
        ),
      ),
      data: (snapshot) {
        final data = mode == DemoViewState.empty ? snapshot.empty() : snapshot;
        final customer = data.customers.firstWhere(
          (c) => c.id == session.customerId,
        );
        return RefreshIndicator(
          onRefresh: () async {
            ref.invalidate(demoSnapshotProvider);
            await ref.read(demoSnapshotProvider.future);
          },
          child: DemoPageBody(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                if (mode == DemoViewState.offline) ...[
                  const DemoNotice(
                    text:
                        'Offline preview · Cached demonstration data from 24 Nov 2026, 10:30 AM. Balances are not live.',
                  ),
                  const SizedBox(height: AppTokens.spacingS4),
                ],
                builder(context, data, customer),
              ],
            ),
          ),
        );
      },
    );
  }
}

class DemoPageBody extends StatelessWidget {
  const DemoPageBody({super.key, required this.child});
  final Widget child;
  @override
  Widget build(BuildContext context) => SingleChildScrollView(
    physics: const AlwaysScrollableScrollPhysics(),
    padding: const EdgeInsets.all(AppTokens.spacingS4),
    child: Center(
      child: ConstrainedBox(
        constraints: const BoxConstraints(maxWidth: 960),
        child: child,
      ),
    ),
  );
}

class DemoNotice extends StatelessWidget {
  const DemoNotice({
    super.key,
    this.text =
        'Demonstration account · Fictional data only. No financial transactions are performed.',
  });
  final String text;
  @override
  Widget build(BuildContext context) => Container(
    padding: const EdgeInsets.all(AppTokens.spacingS3),
    decoration: BoxDecoration(
      color: Theme.of(context).colorScheme.surfaceContainerHighest,
      borderRadius: BorderRadius.circular(AppTokens.radiusControl),
    ),
    child: Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Icon(
          AppIcons.security,
          size: AppTokens.iconSmall,
          color: Theme.of(context).colorScheme.primary,
        ),
        const SizedBox(width: AppTokens.spacingS2),
        Expanded(
          child: Text(text, style: Theme.of(context).textTheme.bodySmall),
        ),
      ],
    ),
  );
}

class DemoSectionHeading extends StatelessWidget {
  const DemoSectionHeading({
    super.key,
    required this.title,
    this.action,
    this.onAction,
  });
  final String title;
  final String? action;
  final VoidCallback? onAction;
  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.only(
      top: AppTokens.spacingS6,
      bottom: AppTokens.spacingS3,
    ),
    child: Row(
      children: [
        Expanded(
          child: Semantics(
            header: true,
            child: Text(
              title,
              style: Theme.of(
                context,
              ).textTheme.titleMedium?.copyWith(fontWeight: FontWeight.w600),
            ),
          ),
        ),
        if (action != null)
          TextButton(onPressed: onAction, child: Text(action!)),
      ],
    ),
  );
}

class DemoCustomerShell extends StatelessWidget {
  const DemoCustomerShell({
    super.key,
    required this.child,
    required this.location,
    required this.onTheme,
  });
  final Widget child;
  final String location;
  final ValueChanged<ThemeMode> onTheme;
  @override
  Widget build(BuildContext context) {
    final index = location.startsWith('/loans')
        ? 1
        : location.startsWith('/payments') || location.startsWith('/receipt')
        ? 2
        : location.startsWith('/profile') ||
              location.startsWith('/change-password')
        ? 3
        : 0;
    final destinations = [
      (icon: AppIcons.dashboard, label: 'Home', path: '/home'),
      (icon: AppIcons.loans, label: 'My loans', path: '/loans'),
      (icon: AppIcons.payments, label: 'Payments', path: '/payments'),
      (icon: AppIcons.profile, label: 'Profile', path: '/profile'),
    ];
    return LayoutBuilder(
      builder: (context, constraints) {
        final rail = constraints.maxWidth >= AppTokens.breakpointMedium;
        return Scaffold(
          appBar: AppBar(
            title: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                if (constraints.maxWidth >= AppTokens.breakpointMedium) ...[
                  const Icon(AppIcons.brand),
                  const SizedBox(width: AppTokens.spacingS2),
                ],
                const Flexible(child: Text('LendFlow')),
              ],
            ),
            actions: [
              if (constraints.maxWidth >= 400)
                const Padding(
                  padding: EdgeInsets.all(AppTokens.spacingS2),
                  child: Center(
                    child: Text(
                      'DEMO',
                      style: TextStyle(fontSize: AppTokens.typeCaptionSize),
                    ),
                  ),
                ),
              if (MediaQuery.textScalerOf(context).scale(14) < 22)
                IconButton(
                  tooltip: 'Notifications',
                  icon: const Icon(AppIcons.notifications),
                  onPressed: () => context.push('/notifications'),
                ),
              PopupMenuButton<String>(
                tooltip: 'More options',
                icon: const Icon(AppIcons.settings),
                onSelected: (value) {
                  if (value == 'notifications') {
                    context.push('/notifications');
                  } else if (value == 'studio') {
                    context.go('/design-system');
                  } else {
                    onTheme(ThemeMode.values.byName(value));
                  }
                },
                itemBuilder: (context) => const [
                  PopupMenuItem(
                    value: 'notifications',
                    child: Text('Notifications'),
                  ),
                  PopupMenuItem(value: 'light', child: Text('Light theme')),
                  PopupMenuItem(value: 'dark', child: Text('Dark theme')),
                  PopupMenuItem(value: 'system', child: Text('System theme')),
                  PopupMenuItem(value: 'studio', child: Text('Design system')),
                ],
              ),
            ],
          ),
          body: SafeArea(
            child: Row(
              children: [
                if (rail)
                  NavigationRail(
                    extended:
                        constraints.maxWidth >= AppTokens.breakpointExpanded,
                    selectedIndex: index,
                    onDestinationSelected: (index) =>
                        context.go(destinations[index].path),
                    destinations: destinations
                        .map(
                          (destination) => NavigationRailDestination(
                            icon: Icon(destination.icon),
                            label: Text(destination.label),
                          ),
                        )
                        .toList(),
                    trailing: IconButton(
                      tooltip: 'Design system',
                      icon: const Icon(AppIcons.studio),
                      onPressed: () => context.go('/design-system'),
                    ),
                  ),
                Expanded(child: child),
              ],
            ),
          ),
          bottomNavigationBar: rail
              ? null
              : NavigationBar(
                  selectedIndex: index,
                  onDestinationSelected: (index) =>
                      context.go(destinations[index].path),
                  destinations: destinations
                      .map(
                        (destination) => NavigationDestination(
                          icon: Icon(destination.icon),
                          label: destination.label,
                        ),
                      )
                      .toList(),
                ),
        );
      },
    );
  }
}

AppStatusSpec installmentStatus(
  DemoSnapshot snapshot,
  DemoInstallment installment,
) {
  if (snapshot.installmentBalance(installment) == 0) {
    return appStatus('payment', 'Paid');
  }
  if (snapshot.paidFor(installment.id) > 0) {
    return appStatus('payment', 'PartiallyPaid');
  }
  if (installment.dueDate.compareTo(snapshot.asOf) < 0) {
    return appStatus('delinquency', 'Overdue');
  }
  if (installment.dueDate == snapshot.asOf) {
    return appStatus('delinquency', 'DueToday');
  }
  return appStatus('payment', 'Pending');
}

Widget demoLoanCard(
  BuildContext context,
  DemoSnapshot snapshot,
  DemoLoan loan, {
  bool masked = false,
}) {
  final remaining = loan.schedule
      .where((s) => snapshot.installmentBalance(s) > 0)
      .toList();
  return Padding(
    padding: const EdgeInsets.only(bottom: AppTokens.spacingS3),
    child: AppLoanCard(
      reference: loan.id,
      title:
          '${loan.type} loan${loan.type == 'Item' && loan.items.isNotEmpty ? ' · ${snapshot.products.firstWhere((p) => p.id == loan.items.first.productId).brand}' : ''}',
      status: appStatus('loan', loan.loanStatus ?? 'Active'),
      totalPayable: loan.totalPayable,
      remaining: snapshot.loanBalance(loan),
      masked: masked,
      nextDue: remaining.isEmpty ? null : demoDate(remaining.first.dueDate),
      onTap: () => context.push('/loans/${loan.id}'),
    ),
  );
}
