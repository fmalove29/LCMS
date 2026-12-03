import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:lendflow_ui/app_ui.dart';

import '../../../../app/demo_preferences.dart';
import '../widgets/demo_widgets.dart';

class DemoHomePage extends ConsumerWidget {
  const DemoHomePage({super.key});
  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final preferences = ref.watch(demoPreferencesProvider);
    return DemoDataView(
      builder: (context, snapshot, customer) {
        final loans = snapshot.loansFor(customer.id),
            next = snapshot.nextPayment(customer.id),
            payments = snapshot
                .paymentsFor(customer.id)
                .reversed
                .take(3)
                .toList();
        return Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'Welcome back,',
                        style: Theme.of(context).textTheme.bodyLarge?.copyWith(
                          color: Theme.of(context).colorScheme.onSurfaceVariant,
                        ),
                      ),
                      const SizedBox(height: AppTokens.spacingS1),
                      Semantics(
                        header: true,
                        child: Text(
                          customer.name.split(' ').first,
                          style: Theme.of(context).textTheme.headlineSmall,
                        ),
                      ),
                    ],
                  ),
                ),
                CircleAvatar(
                  backgroundColor: Theme.of(
                    context,
                  ).colorScheme.surfaceContainerHighest,
                  child: Text(
                    customer.name.split(' ').map((n) => n[0]).take(2).join(),
                  ),
                ),
              ],
            ),
            const SizedBox(height: AppTokens.spacingS6),
            AppBalanceCard(
              balance: snapshot.balanceFor(customer.id),
              paid: snapshot.totalPaidFor(customer.id),
              activeLoans: loans
                  .where((loan) => loan.loanStatus == 'Active')
                  .length,
              masked: preferences.masked,
              onToggleMask: () => ref
                  .read(demoPreferencesProvider.notifier)
                  .setMasked(!preferences.masked),
            ),
            const SizedBox(height: AppTokens.spacingS4),
            if (next != null)
              AppCard(
                compact: true,
                title: 'Next payment due',
                trailing: AppStatusBadge(
                  status: installmentStatus(snapshot, next.installment),
                  withIcon: false,
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    AppFinancialAmount(
                      value: snapshot.installmentBalance(next.installment),
                      large: true,
                      masked: preferences.masked,
                    ),
                    const SizedBox(height: AppTokens.spacingS2),
                    Text(
                      '${demoDate(next.installment.dueDate)} · ${next.loan.type} loan',
                      style: Theme.of(context).textTheme.bodySmall?.copyWith(
                        color: Theme.of(context).colorScheme.onSurfaceVariant,
                      ),
                    ),
                    const SizedBox(height: AppTokens.spacingS3),
                    AppButton(
                      label: 'View payment schedule',
                      variant: AppButtonVariant.outline,
                      trailingIcon: AppIcons.next,
                      fullWidth: true,
                      onPressed: () => context.push('/schedule'),
                    ),
                  ],
                ),
              ),
            const DemoSectionHeading(title: 'Quick actions'),
            LayoutBuilder(
              builder: (context, constraints) => Wrap(
                spacing: AppTokens.spacingS3,
                runSpacing: AppTokens.spacingS3,
                children: [
                  for (final action in [
                    (label: 'My loans', icon: AppIcons.loans, route: '/loans'),
                    (
                      label: 'Payment schedule',
                      icon: AppIcons.calendar,
                      route: '/schedule',
                    ),
                    (
                      label: 'Payment history',
                      icon: AppIcons.receipt,
                      route: '/payments',
                    ),
                    (
                      label: 'Statement',
                      icon: AppIcons.document,
                      route: '/statement',
                    ),
                  ])
                    SizedBox(
                      width: (constraints.maxWidth - AppTokens.spacingS3) / 2,
                      child: AppButton(
                        label: action.label,
                        variant: AppButtonVariant.outline,
                        leadingIcon: action.icon,
                        fullWidth: true,
                        onPressed: () => context.go(action.route),
                      ),
                    ),
                ],
              ),
            ),
            DemoSectionHeading(
              title: 'Your active loans',
              action: 'View all',
              onAction: () => context.go('/loans'),
            ),
            if (loans.isEmpty)
              const AppStatePanel(
                title: 'No active loans',
                description:
                    'Your demonstration loan accounts will appear here.',
                icon: AppIcons.loans,
              ),
            ...loans
                .where((loan) => loan.loanStatus == 'Active')
                .map(
                  (loan) => demoLoanCard(
                    context,
                    snapshot,
                    loan,
                    masked: preferences.masked,
                  ),
                ),
            DemoSectionHeading(
              title: 'Recent activity',
              action: 'History',
              onAction: () => context.go('/payments'),
            ),
            ...payments.map(
              (payment) => Padding(
                padding: const EdgeInsets.only(bottom: AppTokens.spacingS3),
                child: AppPaymentCard(
                  reference: payment.id,
                  date: demoDate(payment.date),
                  method: payment.method,
                  amount: payment.amount,
                  status: appStatus('payment', payment.status),
                  masked: preferences.masked,
                  onTap: () => context.push('/receipt/${payment.id}'),
                ),
              ),
            ),
            const SizedBox(height: AppTokens.spacingS4),
            const DemoNotice(),
          ],
        );
      },
    );
  }
}

class DemoLoansPage extends ConsumerStatefulWidget {
  const DemoLoansPage({super.key});
  @override
  ConsumerState<DemoLoansPage> createState() => _DemoLoansPageState();
}

class _DemoLoansPageState extends ConsumerState<DemoLoansPage> {
  String filter = 'All';
  @override
  Widget build(BuildContext context) {
    final masked = ref.watch(demoPreferencesProvider).masked;
    return DemoDataView(
      builder: (context, snapshot, customer) {
        final loans = snapshot
            .loansFor(customer.id)
            .where(
              (loan) => filter == 'Cash loans'
                  ? loan.type == 'Cash'
                  : filter == 'Item loans'
                  ? loan.type == 'Item'
                  : filter == 'Completed'
                  ? loan.loanStatus == 'Completed'
                  : true,
            )
            .toList();
        return Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Semantics(
              header: true,
              child: Text(
                'My loans',
                style: Theme.of(context).textTheme.headlineSmall,
              ),
            ),
            const SizedBox(height: AppTokens.spacingS2),
            Text(
              'A clear view of your demonstration accounts.',
              style: TextStyle(
                color: Theme.of(context).colorScheme.onSurfaceVariant,
              ),
            ),
            const SizedBox(height: AppTokens.spacingS4),
            Wrap(
              spacing: AppTokens.spacingS2,
              runSpacing: AppTokens.spacingS2,
              children: [
                for (final option in [
                  'All',
                  'Cash loans',
                  'Item loans',
                  'Completed',
                ])
                  ChoiceChip(
                    label: Text(option),
                    selected: filter == option,
                    onSelected: (_) => setState(() => filter = option),
                  ),
              ],
            ),
            const SizedBox(height: AppTokens.spacingS4),
            if (loans.isEmpty)
              const AppStatePanel(
                title: 'No matching loans',
                description:
                    'Choose another loan type to explore the prototype.',
                icon: AppIcons.loans,
              ),
            ...loans.map(
              (loan) => demoLoanCard(context, snapshot, loan, masked: masked),
            ),
            const SizedBox(height: AppTokens.spacingS4),
            const DemoNotice(),
          ],
        );
      },
    );
  }
}

class DemoLoanDetailsPage extends ConsumerStatefulWidget {
  const DemoLoanDetailsPage({super.key, required this.id});
  final String id;
  @override
  ConsumerState<DemoLoanDetailsPage> createState() =>
      _DemoLoanDetailsPageState();
}

class _DemoLoanDetailsPageState extends ConsumerState<DemoLoanDetailsPage> {
  String tab = 'Overview';
  @override
  Widget build(BuildContext context) {
    final masked = ref.watch(demoPreferencesProvider).masked;
    return DemoDataView(
      builder: (context, snapshot, customer) {
        final matches = snapshot
            .loansFor(customer.id)
            .where((loan) => loan.id == widget.id);
        if (matches.isEmpty) {
          return const AppStatePanel(
            title: 'Loan not found',
            description: 'Choose a demonstration loan from My loans.',
          );
        }
        final loan = matches.first;
        return Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Align(
              alignment: AlignmentDirectional.centerStart,
              child: TextButton.icon(
                onPressed: () => context.go('/loans'),
                icon: const Icon(AppIcons.back, size: AppTokens.iconSmall),
                label: const Text('My loans'),
              ),
            ),
            Text(
              '${loan.type} loan',
              style: Theme.of(context).textTheme.headlineSmall,
            ),
            const SizedBox(height: AppTokens.spacingS2),
            Row(
              children: [
                Expanded(
                  child: Text(
                    loan.id,
                    style: TextStyle(
                      color: Theme.of(context).colorScheme.onSurfaceVariant,
                    ),
                  ),
                ),
                AppStatusBadge(status: appStatus('loan', loan.loanStatus!)),
              ],
            ),
            const SizedBox(height: AppTokens.spacingS6),
            AppCard(
              title: 'Remaining balance',
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  AppFinancialAmount(
                    value: snapshot.loanBalance(loan),
                    large: true,
                    masked: masked,
                  ),
                  const SizedBox(height: AppTokens.spacingS4),
                  LinearProgressIndicator(
                    value:
                        (loan.totalPayable - snapshot.loanBalance(loan)) /
                        loan.totalPayable,
                    borderRadius: BorderRadius.circular(
                      AppTokens.radiusControl,
                    ),
                  ),
                  const SizedBox(height: AppTokens.spacingS2),
                  Text(
                    '${((loan.totalPayable - snapshot.loanBalance(loan)) / loan.totalPayable * 100).round()}% repaid · Demonstration account',
                    style: Theme.of(context).textTheme.bodySmall,
                  ),
                ],
              ),
            ),
            const SizedBox(height: AppTokens.spacingS4),
            Wrap(
              spacing: AppTokens.spacingS2,
              runSpacing: AppTokens.spacingS2,
              children: [
                for (final value in [
                  'Overview',
                  'Schedule',
                  'History',
                  if (loan.type == 'Item') 'Items',
                ])
                  ChoiceChip(
                    label: Text(value),
                    selected: tab == value,
                    onSelected: (_) => setState(() => tab = value),
                  ),
              ],
            ),
            const SizedBox(height: AppTokens.spacingS4),
            if (tab == 'Overview') ...[
              AppCard(
                title: 'Financial summary',
                child: AppFinancialSummary(
                  masked: masked,
                  rows: [
                    (label: 'Principal', value: loan.principal),
                    (label: 'Interest · 3% per term', value: loan.interest),
                    (label: 'Total payable', value: loan.totalPayable),
                    (
                      label: 'Total paid',
                      value: loan.totalPayable - snapshot.loanBalance(loan),
                    ),
                    (label: 'Outstanding', value: snapshot.loanBalance(loan)),
                  ],
                ),
              ),
              const SizedBox(height: AppTokens.spacingS4),
              const DemoNotice(
                text:
                    'Demonstration assumption: a flat 3% charge per whole loan term. These are illustrative amounts, not production lending rules.',
              ),
            ],
            if (tab == 'Schedule')
              AppPaymentSchedule(
                masked: masked,
                entries: [
                  for (final entry in loan.schedule)
                    AppScheduleEntry(
                      reference: loan.id,
                      number: entry.number,
                      dueDate: demoDate(entry.dueDate),
                      amount: entry.amount,
                      paid: snapshot.paidFor(entry.id),
                      status: installmentStatus(snapshot, entry),
                    ),
                ],
              ),
            if (tab == 'History') ...[
              AppCard(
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
              ),
              const SizedBox(height: AppTokens.spacingS4),
              ...snapshot
                  .paymentsFor(customer.id)
                  .where(
                    (payment) => payment.allocations.any(
                      (allocation) => allocation.loanId == loan.id,
                    ),
                  )
                  .map(
                    (payment) => Padding(
                      padding: const EdgeInsets.only(
                        bottom: AppTokens.spacingS3,
                      ),
                      child: AppPaymentCard(
                        reference: payment.id,
                        date: demoDate(payment.date),
                        method: payment.method,
                        amount: payment.amount,
                        status: appStatus('payment', payment.status),
                        masked: masked,
                        onTap: () => context.push('/receipt/${payment.id}'),
                      ),
                    ),
                  ),
            ],
            if (tab == 'Items')
              AppCard(
                title: 'Merchandise details',
                child: Column(
                  children: [
                    for (final item in loan.items)
                      ListTile(
                        contentPadding: EdgeInsets.zero,
                        leading: const Icon(AppIcons.itemLoan),
                        title: Text(
                          snapshot.products
                              .firstWhere((p) => p.id == item.productId)
                              .name,
                        ),
                        subtitle: Text(
                          '${snapshot.products.firstWhere((p) => p.id == item.productId).brand} · Quantity ${item.quantity}',
                        ),
                        trailing: Text(
                          appMoney(
                            item.unitPrice * item.quantity,
                            masked: masked,
                          ),
                        ),
                      ),
                  ],
                ),
              ),
          ],
        );
      },
    );
  }
}

class DemoPaymentsPage extends ConsumerStatefulWidget {
  const DemoPaymentsPage({super.key});
  @override
  ConsumerState<DemoPaymentsPage> createState() => _DemoPaymentsPageState();
}

class _DemoPaymentsPageState extends ConsumerState<DemoPaymentsPage> {
  String type = 'All loans';
  DateTimeRange? range;
  @override
  Widget build(BuildContext context) {
    final masked = ref.watch(demoPreferencesProvider).masked;
    return DemoDataView(
      builder: (context, snapshot, customer) {
        final payments =
            snapshot
                .paymentsFor(customer.id)
                .where(
                  (payment) =>
                      (range == null ||
                          (payment.date.compareTo(
                                    range!.start.toIso8601String().substring(
                                      0,
                                      10,
                                    ),
                                  ) >=
                                  0 &&
                              payment.date.compareTo(
                                    range!.end.toIso8601String().substring(
                                      0,
                                      10,
                                    ),
                                  ) <=
                                  0)) &&
                      (type == 'All loans' ||
                          payment.allocations.any(
                            (allocation) =>
                                snapshot.loans
                                    .firstWhere(
                                      (loan) => loan.id == allocation.loanId,
                                    )
                                    .type ==
                                (type == 'Cash loans' ? 'Cash' : 'Item'),
                          )),
                )
                .toList()
              ..sort((a, b) => b.date.compareTo(a.date));
        final total = payments
            .where((p) => p.status == 'Posted')
            .fold(0, (sum, p) => sum + p.amount);
        return Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Text(
              'Payment history',
              style: Theme.of(context).textTheme.headlineSmall,
            ),
            const SizedBox(height: AppTokens.spacingS2),
            Text(
              'Your recorded demonstration payments and receipts.',
              style: TextStyle(
                color: Theme.of(context).colorScheme.onSurfaceVariant,
              ),
            ),
            const SizedBox(height: AppTokens.spacingS6),
            AppCard(
              title: 'Total paid in matching receipts',
              description: '${payments.length} demonstration payments',
              child: AppFinancialAmount(
                value: total,
                masked: masked,
                large: true,
              ),
            ),
            const SizedBox(height: AppTokens.spacingS4),
            AppSelect(
              label: 'Loan type',
              value: type,
              options: const ['All loans', 'Cash loans', 'Item loans'],
              onChanged: (value) => setState(() => type = value),
            ),
            const SizedBox(height: AppTokens.spacingS3),
            AppButton(
              label: range == null
                  ? 'All demonstration dates'
                  : '${demoDate(range!.start.toIso8601String())} – ${demoDate(range!.end.toIso8601String())}',
              leadingIcon: AppIcons.calendar,
              variant: AppButtonVariant.outline,
              onPressed: () async {
                final result = await showDateRangePicker(
                  context: context,
                  firstDate: DateTime(2020),
                  lastDate: DateTime(2027),
                  initialDateRange: range,
                );
                if (result != null && mounted) setState(() => range = result);
              },
            ),
            if (range != null)
              TextButton(
                onPressed: () => setState(() => range = null),
                child: const Text('Clear date filter'),
              ),
            const SizedBox(height: AppTokens.spacingS4),
            if (payments.isEmpty)
              const AppStatePanel(
                title: 'No payments in this view',
                description:
                    'Clear the date or loan-type filter to see the demonstration history.',
                icon: AppIcons.receipt,
              ),
            ...payments.map(
              (payment) => Padding(
                padding: const EdgeInsets.only(bottom: AppTokens.spacingS3),
                child: AppPaymentCard(
                  reference: payment.id,
                  date: demoDate(payment.date),
                  method: payment.method,
                  amount: payment.amount,
                  status: appStatus('payment', payment.status),
                  masked: masked,
                  onTap: () => context.push('/receipt/${payment.id}'),
                ),
              ),
            ),
            const SizedBox(height: AppTokens.spacingS4),
            const DemoNotice(
              text:
                  'Customers can view receipts but cannot create official payment transactions in this prototype.',
            ),
          ],
        );
      },
    );
  }
}

class DemoReceiptPage extends ConsumerStatefulWidget {
  const DemoReceiptPage({super.key, required this.id});
  final String id;
  @override
  ConsumerState<DemoReceiptPage> createState() => _DemoReceiptPageState();
}

class _DemoReceiptPageState extends ConsumerState<DemoReceiptPage> {
  bool preparing = false;
  @override
  Widget build(BuildContext context) {
    final masked = ref.watch(demoPreferencesProvider).masked;
    return DemoDataView(
      builder: (context, snapshot, customer) {
        final matches = snapshot
            .paymentsFor(customer.id)
            .where((p) => p.id == widget.id);
        if (matches.isEmpty) {
          return const AppStatePanel(
            title: 'Receipt not found',
            description: 'Choose a payment from the demonstration history.',
          );
        }
        final payment = matches.first;
        final receipt =
            'LENDFLOW · DEMONSTRATION RECEIPT\nNot official proof of payment.\n${payment.id}\n${customer.name}\n${demoDate(payment.date)}\n${appMoney(payment.amount, masked: masked)}\n${payment.method} · ${payment.status}';
        return Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Text(
              'Payment details',
              style: Theme.of(context).textTheme.headlineSmall,
            ),
            const SizedBox(height: AppTokens.spacingS4),
            const DemoNotice(
              text: 'Demonstration receipt only. No official payment occurred.',
            ),
            const SizedBox(height: AppTokens.spacingS4),
            AppCard(
              title: 'LendFlow',
              description: payment.id,
              trailing: AppStatusBadge(
                status: appStatus('payment', payment.status),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Text(customer.name),
                  const SizedBox(height: AppTokens.spacingS2),
                  Text(
                    '${demoDate(payment.date)} · ${payment.method}',
                    style: TextStyle(
                      color: Theme.of(context).colorScheme.onSurfaceVariant,
                    ),
                  ),
                  const SizedBox(height: AppTokens.spacingS6),
                  AppFinancialAmount(
                    value: payment.amount,
                    large: true,
                    masked: masked,
                  ),
                  const SizedBox(height: AppTokens.spacingS6),
                  Text(
                    'Loan allocation',
                    style: Theme.of(context).textTheme.titleSmall,
                  ),
                  ...payment.allocations.map(
                    (a) => ListTile(
                      contentPadding: EdgeInsets.zero,
                      title: Text(a.loanId),
                      subtitle: Text(a.installmentId),
                      trailing: Text(appMoney(a.amount, masked: masked)),
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(height: AppTokens.spacingS4),
            AppButton(
              label: 'Download receipt preview',
              leadingIcon: AppIcons.download,
              fullWidth: true,
              loading: preparing,
              onPressed: () async {
                setState(() => preparing = true);
                await Future<void>.delayed(const Duration(milliseconds: 300));
                if (!context.mounted) return;
                setState(() => preparing = false);
                showModalBottomSheet<void>(
                  context: context,
                  useSafeArea: true,
                  isScrollControlled: true,
                  builder: (context) => SingleChildScrollView(
                    padding: const EdgeInsets.all(AppTokens.spacingS6),
                    child: Column(
                      mainAxisSize: MainAxisSize.min,
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        Text(
                          'Demo download prepared',
                          style: Theme.of(context).textTheme.titleLarge,
                        ),
                        const SizedBox(height: AppTokens.spacingS3),
                        const Text(
                          'This is a mock download action. You can copy the fictional receipt text below.',
                        ),
                        const SizedBox(height: AppTokens.spacingS4),
                        SelectableText(receipt),
                        const SizedBox(height: AppTokens.spacingS4),
                        AppButton(
                          label: 'Copy demo receipt',
                          leadingIcon: AppIcons.copy,
                          onPressed: () async {
                            await Clipboard.setData(
                              ClipboardData(text: receipt),
                            );
                            if (context.mounted) {
                              Navigator.pop(context);
                              ScaffoldMessenger.of(context).showSnackBar(
                                const SnackBar(
                                  content: Text('Demo receipt copied.'),
                                ),
                              );
                            }
                          },
                        ),
                      ],
                    ),
                  ),
                );
              },
            ),
          ],
        );
      },
    );
  }
}
