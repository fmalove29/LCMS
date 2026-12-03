import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:lendflow_ui/app_ui.dart';
import '../../../app/demo_preferences.dart';
import '../../demo/domain/demo_models.dart';
import '../domain/lending_repository.dart';
import 'lending_providers.dart';
import 'products_page.dart';

class LendingPage extends ConsumerWidget {
  const LendingPage({
    super.key,
    required this.location,
    this.loanId,
    this.paymentId,
  });
  final String location;
  final String? loanId, paymentId;
  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final async = ref.watch(lendingWorkspaceProvider),
        preferences = ref.watch(demoPreferencesProvider);
    final index = location.startsWith('/loans')
        ? 1
        : location.startsWith('/payments')
        ? 2
        : location == '/products' || location == '/orders'
        ? 3
        : location == '/profile'
        ? 4
        : 0;
    final paths = ['/home', '/loans', '/payments', '/products', '/profile'];
    const destinations = [
      NavigationDestination(icon: Icon(AppIcons.dashboard), label: 'Home'),
      NavigationDestination(icon: Icon(AppIcons.loans), label: 'My Loans'),
      NavigationDestination(icon: Icon(AppIcons.payments), label: 'Payments'),
      NavigationDestination(icon: Icon(AppIcons.itemLoan), label: 'Products'),
      NavigationDestination(icon: Icon(AppIcons.profile), label: 'Profile'),
    ];
    void select(int value) => context.go(paths[value]);
    Widget content = async.when(
      skipLoadingOnRefresh: false,
      skipLoadingOnReload: false,
      loading: () => const Column(
        children: [
          AppTopLoader(label: 'Loading saved records'),
          Expanded(child: AppPageSkeleton(label: 'Loading saved records')),
        ],
      ),
      error: (_, _) => Center(
        child: AppStatePanel(
          title: 'Unable to load your account',
          description: 'Check your connection and access, then retry.',
          action: AppButton(
            label: 'Retry',
            onPressed: () => ref.invalidate(lendingWorkspaceProvider),
          ),
        ),
      ),
      data: (workspace) {
        final selection = workspace.isStaff
            ? ref.watch(lendingSelectionProvider) ?? workspace.currentCustomerId
            : workspace.currentCustomerId;
        final customers = workspace.data.customers
            .where((customer) => customer.id == selection)
            .toList();
        final customer = customers.isEmpty ? null : customers.first;
        final body = <Widget>[
          if (workspace.isStaff) ...[
            const Text('Staff view · Select an authorized customer account.'),
            AppSelect(
              label: 'Customer account',
              value: selection ?? '',
              options: ['', ...workspace.data.customers.map((c) => c.id)],
              optionLabels: {
                '': 'Choose customer',
                for (final c in workspace.data.customers) c.id: c.name,
              },
              onChanged: (value) =>
                  ref.read(lendingSelectionProvider.notifier).select(value),
            ),
            for (final c in workspace.data.customers.where(
              (c) => c.id == selection,
            ))
              Text(c.name, style: Theme.of(context).textTheme.titleMedium),
            const SizedBox(height: AppTokens.spacingS4),
          ],
          if (workspace.isOwner)
            AppButton(
              label: 'Interest & payment terms',
              onPressed: () => context.push('/plans'),
            ),
          if (customer == null)
            AppStatePanel(
              title: workspace.isStaff
                  ? 'Select a customer'
                  : 'Your customer account is not linked',
              description: workspace.isStaff
                  ? 'Create customers in the web workspace, then select an account here.'
                  : 'Ask the owner to link your Supabase Auth user to your customer record. No sample records are shown.',
            ),
          if (location == '/products' || location == '/orders')
            LiveProductsContent(
              workspace: workspace,
              ordersOnly: location == '/orders',
            ),
          if (customer != null &&
              location != '/products' &&
              location != '/orders')
            ..._customerContent(
              context,
              ref,
              workspace,
              customer,
              preferences.masked,
            ),
        ];
        return RefreshIndicator(
          onRefresh: () async {
            ref.invalidate(lendingWorkspaceProvider);
            await ref.read(lendingWorkspaceProvider.future);
          },
          child: SingleChildScrollView(
            physics: const AlwaysScrollableScrollPhysics(),
            padding: const EdgeInsets.all(AppTokens.spacingS4),
            child: Center(
              child: ConstrainedBox(
                constraints: const BoxConstraints(maxWidth: 960),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: body,
                ),
              ),
            ),
          ),
        );
      },
    );
    return LayoutBuilder(
      builder: (context, box) {
        final rail = box.maxWidth >= 840;
        return Scaffold(
          appBar: AppBar(
            title: const Text('LendFlow'),
            actions: [
              IconButton(
                tooltip: 'Refresh records',
                onPressed: () => ref.invalidate(lendingWorkspaceProvider),
                icon: const Icon(AppIcons.retry),
              ),
              IconButton(
                tooltip: 'Account',
                onPressed: () => context.go('/account'),
                icon: const Icon(AppIcons.profile),
              ),
            ],
          ),
          body: SafeArea(
            child: Row(
              children: [
                if (rail)
                  NavigationRail(
                    selectedIndex: index,
                    onDestinationSelected: select,
                    labelType: NavigationRailLabelType.all,
                    destinations: const [
                      NavigationRailDestination(
                        icon: Icon(AppIcons.dashboard),
                        label: Text('Home'),
                      ),
                      NavigationRailDestination(
                        icon: Icon(AppIcons.loans),
                        label: Text('My Loans'),
                      ),
                      NavigationRailDestination(
                        icon: Icon(AppIcons.payments),
                        label: Text('Payments'),
                      ),
                      NavigationRailDestination(
                        icon: Icon(AppIcons.itemLoan),
                        label: Text('Products'),
                      ),
                      NavigationRailDestination(
                        icon: Icon(AppIcons.profile),
                        label: Text('Profile'),
                      ),
                    ],
                  ),
                Expanded(child: content),
              ],
            ),
          ),
          bottomNavigationBar: rail
              ? null
              : NavigationBar(
                  selectedIndex: index,
                  onDestinationSelected: select,
                  destinations: destinations,
                ),
        );
      },
    );
  }

  List<Widget> _customerContent(
    BuildContext context,
    WidgetRef ref,
    LendingWorkspace workspace,
    DemoCustomer customer,
    bool masked,
  ) {
    final data = workspace.data,
        loans = data.loans.where((l) => l.customerId == customer.id).toList(),
        payments = data.paymentsFor(customer.id)
          ..sort((a, b) => b.date.compareTo(a.date));
    if (loanId != null) {
      final matches = loans.where((l) => l.id == loanId).toList();
      if (matches.isEmpty) {
        return [
          const AppStatePanel(
            title: 'Loan not found',
            description: 'This loan is not available to your account.',
          ),
        ];
      }
      return [
        LiveLoanDetails(
          key: ValueKey(loanId),
          loan: matches.first,
          data: data,
          masked: masked,
        ),
      ];
    }
    if (paymentId != null) {
      final matches = payments.where((p) => p.id == paymentId).toList();
      if (matches.isEmpty) {
        return [
          const AppStatePanel(
            title: 'Payment not found',
            description: 'This payment is not available to your account.',
          ),
        ];
      }
      final payment = matches.first;
      return [
        Text(
          'Payment Record',
          style: Theme.of(context).textTheme.headlineSmall,
        ),
        const SizedBox(height: 16),
        AppCard(
          title: payment.reference.isEmpty ? payment.id : payment.reference,
          description: payment.id,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              AppStatusBadge(status: appStatus('payment', payment.status)),
              const SizedBox(height: 16),
              AppFinancialAmount(
                value: payment.amount,
                large: true,
                masked: masked,
              ),
              Text('${payment.date} · ${payment.method}'),
              if (payment.remarks.isNotEmpty) Text(payment.remarks),
              if (payment.reversalReason != null)
                Text('Reversal reason: ${payment.reversalReason}'),
              for (final a in payment.allocations)
                ListTile(
                  contentPadding: EdgeInsets.zero,
                  title: Text(a.loanId),
                  subtitle: Text(a.installmentId),
                  trailing: AppFinancialAmount(value: a.amount, masked: masked),
                ),
            ],
          ),
        ),
        AppButton(
          label: 'Back to payments',
          variant: AppButtonVariant.outline,
          onPressed: () => context.go('/payments'),
        ),
      ];
    }
    if (location == '/profile') {
      return [
        Text('Profile', style: Theme.of(context).textTheme.headlineSmall),
        const SizedBox(height: 16),
        AppCard(
          title: customer.name,
          description: customer.id,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(customer.email),
              Text(customer.mobile),
              const SizedBox(height: 12),
              AppStatusBadge(
                status: appStatus('account', customer.accountStatus),
              ),
            ],
          ),
        ),
        const SizedBox(height: 16),
        AppCard(
          title: 'Preferences',
          child: Column(
            children: [
              SwitchListTile(
                title: const Text('Privacy mode'),
                subtitle: const Text('Mask financial amounts'),
                value: masked,
                onChanged: (value) =>
                    ref.read(demoPreferencesProvider.notifier).setMasked(value),
              ),
              AppSelect(
                label: 'Theme',
                value: ref.watch(demoPreferencesProvider).theme.name,
                options: ThemeMode.values.map((mode) => mode.name).toList(),
                onChanged: (value) => ref
                    .read(demoPreferencesProvider.notifier)
                    .setTheme(ThemeMode.values.byName(value)),
              ),
            ],
          ),
        ),
        if (workspace.isOwner)
          AppButton(
            label: 'Interest & payment terms',
            onPressed: () => context.push('/plans'),
          ),
        AppButton(
          label: 'Account & sign out',
          variant: AppButtonVariant.outline,
          onPressed: () => context.go('/account'),
        ),
      ];
    }
    if (location == '/loans') {
      return [
        Text('My Loans', style: Theme.of(context).textTheme.headlineSmall),
        const SizedBox(height: 16),
        if (loans.isEmpty)
          const AppStatePanel(
            title: 'No loans yet',
            description: 'Saved applications will appear here.',
          ),
        ...loans.map(
          (loan) => Padding(
            padding: const EdgeInsets.only(bottom: 16),
            child: _loanCard(context, data, loan, masked),
          ),
        ),
      ];
    }
    if (location == '/payments') {
      return [
        Text(
          'Payment History',
          style: Theme.of(context).textTheme.headlineSmall,
        ),
        const SizedBox(height: 16),
        if (payments.isEmpty)
          const AppStatePanel(
            title: 'No payments yet',
            description: 'Your saved payment records will appear here.',
          ),
        ...payments.map(
          (p) => Padding(
            padding: const EdgeInsets.only(bottom: 12),
            child: _paymentCard(context, p, masked),
          ),
        ),
      ];
    }
    if (location == '/schedule' || location == '/statement') {
      return [
        Text(
          'Statement of Account',
          style: Theme.of(context).textTheme.headlineSmall,
        ),
        const SizedBox(height: 16),
        ...loans
            .where((l) => l.loanStatus != null)
            .map(
              (loan) => Padding(
                padding: const EdgeInsets.only(bottom: 16),
                child: LiveLoanDetails(
                  key: ValueKey(loan.id),
                  loan: loan,
                  data: data,
                  masked: masked,
                ),
              ),
            ),
      ];
    }
    final next = data.nextPayment(customer.id);
    return [
      Text('Welcome back,', style: Theme.of(context).textTheme.bodyLarge),
      Text(customer.name, style: Theme.of(context).textTheme.headlineSmall),
      const SizedBox(height: 16),
      AppBalanceCard(
        balance: data.balanceFor(customer.id),
        paid: data.totalPaidFor(customer.id),
        activeLoans: loans.where((l) => l.loanStatus == 'Active').length,
        masked: masked,
        onToggleMask: () =>
            ref.read(demoPreferencesProvider.notifier).setMasked(!masked),
      ),
      const SizedBox(height: 16),
      if (next != null)
        AppCard(
          title: 'Next daily payment',
          description: next.installment.dueDate,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              AppFinancialAmount(
                value: data.installmentBalance(next.installment),
                masked: masked,
              ),
              AppStatusBadge(
                status: appStatus(
                  'delinquency',
                  next.installment.dueDate.compareTo(data.asOf) < 0
                      ? 'Overdue'
                      : next.installment.dueDate == data.asOf
                      ? 'DueToday'
                      : 'Current',
                ),
              ),
              AppButton(
                label: 'View payment schedule',
                variant: AppButtonVariant.outline,
                onPressed: () => context.push('/loans/${next.loan.id}'),
              ),
            ],
          ),
        ),
      const SizedBox(height: 16),
      AppButton(
        label: 'My loans',
        variant: AppButtonVariant.outline,
        onPressed: () => context.go('/loans'),
      ),
      const SizedBox(height: 12),
      AppButton(
        label: 'Payment history',
        variant: AppButtonVariant.outline,
        onPressed: () => context.go('/payments'),
      ),
      const SizedBox(height: 16),
      Text('Your loans', style: Theme.of(context).textTheme.titleLarge),
      ...loans
          .take(3)
          .map(
            (loan) => Padding(
              padding: const EdgeInsets.only(top: 12),
              child: _loanCard(context, data, loan, masked),
            ),
          ),
      const SizedBox(height: 16),
      Text('Recent payments', style: Theme.of(context).textTheme.titleLarge),
      ...payments
          .take(3)
          .map(
            (p) => Padding(
              padding: const EdgeInsets.only(top: 12),
              child: _paymentCard(context, p, masked),
            ),
          ),
      if (workspace.isOwner)
        AppButton(
          label: 'Interest & payment terms',
          onPressed: () => context.push('/plans'),
        ),
      const SizedBox(height: 16),
      Text(
        'Live records · As of ${data.asOf}',
        style: Theme.of(context).textTheme.bodySmall,
      ),
    ];
  }
}

Widget _loanCard(
  BuildContext context,
  DemoSnapshot data,
  DemoLoan loan,
  bool masked,
) => loan.loanStatus == null
    ? AppCard(
        title: '${loan.type} loan application',
        description: loan.id,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            AppStatusBadge(status: appStatus('approval', loan.approvalStatus)),
            AppFinancialSummary(
              masked: masked,
              rows: [
                (label: 'Quoted principal', value: loan.principal),
                (label: 'Whole-term interest', value: loan.interest),
                (label: 'Quoted total', value: loan.totalPayable),
              ],
            ),
            AppButton(
              label: 'View application',
              variant: AppButtonVariant.outline,
              onPressed: () => context.push('/loans/${loan.id}'),
            ),
          ],
        ),
      )
    : AppLoanCard(
        reference: loan.id,
        title: '${loan.type} loan',
        status: appStatus(
          loan.loanStatus == null ? 'approval' : 'loan',
          loan.loanStatus ?? loan.approvalStatus,
        ),
        totalPayable: loan.totalPayable,
        remaining: data.loanBalance(loan),
        masked: masked,
        onTap: () => context.push('/loans/${loan.id}'),
      );
Widget _paymentCard(BuildContext context, DemoPayment payment, bool masked) =>
    AppPaymentCard(
      reference: payment.id,
      date: payment.date,
      method: payment.method,
      amount: payment.amount,
      status: appStatus('payment', payment.status),
      masked: masked,
      onTap: () => context.push('/receipt/${payment.id}'),
    );

class LiveLoanDetails extends StatefulWidget {
  const LiveLoanDetails({
    super.key,
    required this.loan,
    required this.data,
    required this.masked,
  });
  final DemoLoan loan;
  final DemoSnapshot data;
  final bool masked;
  @override
  State<LiveLoanDetails> createState() => _LiveLoanDetailsState();
}

class _LiveLoanDetailsState extends State<LiveLoanDetails> {
  int visible = 30;
  @override
  Widget build(BuildContext context) {
    final loan = widget.loan, data = widget.data;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Text('Loan Details', style: Theme.of(context).textTheme.headlineSmall),
        const SizedBox(height: 16),
        AppCard(
          title: loan.id,
          description:
              '${loan.planName.isEmpty ? '' : '${loan.planName} · '}${loan.schedule.length} daily calendar-day payments',
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              AppStatusBadge(
                status: appStatus('approval', loan.approvalStatus),
              ),
              if (loan.loanStatus != null)
                AppStatusBadge(status: appStatus('loan', loan.loanStatus!)),
              const SizedBox(height: 16),
              AppFinancialSummary(
                masked: widget.masked,
                rows: [
                  (label: 'Principal', value: loan.principal),
                  (label: 'Interest for the whole term', value: loan.interest),
                  (label: 'Total payable', value: loan.totalPayable),
                  if (loan.loanStatus != null)
                    (label: 'Remaining balance', value: data.loanBalance(loan)),
                ],
              ),
              if (loan.remarks.isNotEmpty) Text(loan.remarks),
              if (loan.loanStatus == null)
                const Text('Due dates are provisional until release.'),
            ],
          ),
        ),
        const SizedBox(height: 16),
        Text(
          'Daily payment schedule',
          style: Theme.of(context).textTheme.titleLarge,
        ),
        AppPaymentSchedule(
          masked: widget.masked,
          entries: loan.schedule.take(visible).map((s) {
            final paid = data.paidFor(s.id);
            return AppScheduleEntry(
              reference: loan.id,
              number: s.number,
              dueDate: s.dueDate,
              amount: s.amount,
              paid: paid,
              status: appStatus(
                'payment',
                paid >= s.amount
                    ? 'Paid'
                    : paid > 0
                    ? 'PartiallyPaid'
                    : 'Pending',
              ),
            );
          }).toList(),
        ),
        if (loan.schedule.length > visible)
          AppButton(
            label: 'Show next 30 installments',
            variant: AppButtonVariant.outline,
            onPressed: () => setState(() => visible += 30),
          ),
        const SizedBox(height: 16),
        AppApprovalTimeline(
          events: loan.history
              .map(
                (e) => AppTimelineEvent(
                  title: e.action,
                  subtitle: '${e.date} · ${e.actor}',
                  remarks: e.remarks,
                ),
              )
              .toList(),
        ),
      ],
    );
  }
}
