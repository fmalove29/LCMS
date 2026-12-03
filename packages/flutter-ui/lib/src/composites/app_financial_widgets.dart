import 'package:flutter/material.dart';

import '../components/app_components.dart';
import '../foundations/app_icons.dart';
import '../foundations/app_status.g.dart';
import '../foundations/app_tokens.g.dart';

class AppBalanceCard extends StatelessWidget {
  const AppBalanceCard({
    super.key,
    required this.balance,
    required this.paid,
    required this.activeLoans,
    required this.masked,
    required this.onToggleMask,
  });
  final int balance, paid, activeLoans;
  final bool masked;
  final VoidCallback onToggleMask;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    return Container(
      padding: const EdgeInsets.all(AppTokens.spacingS6),
      decoration: BoxDecoration(
        color: colors.primary,
        borderRadius: BorderRadius.circular(AppTokens.radiusCard),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Expanded(
                child: Text(
                  'Total outstanding balance',
                  style: TextStyle(
                    color: colors.onPrimary,
                    fontSize: AppTokens.typeBodySize,
                  ),
                ),
              ),
              IconButton(
                onPressed: onToggleMask,
                tooltip: masked ? 'Show balances' : 'Hide balances',
                icon: Icon(
                  masked ? AppIcons.eyeOff : AppIcons.eye,
                  color: colors.onPrimary,
                ),
              ),
            ],
          ),
          AppFinancialAmount(
            value: balance,
            masked: masked,
            large: true,
            color: colors.onPrimary,
          ),
          const SizedBox(height: AppTokens.spacingS6),
          Wrap(
            spacing: AppTokens.spacingS8,
            runSpacing: AppTokens.spacingS4,
            children: [
              Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    'Total paid',
                    style: TextStyle(
                      color: colors.onPrimary,
                      fontSize: AppTokens.typeCaptionSize,
                    ),
                  ),
                  const SizedBox(height: AppTokens.spacingS1),
                  AppFinancialAmount(
                    value: paid,
                    masked: masked,
                    color: colors.onPrimary,
                  ),
                ],
              ),
              Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    'Active loans',
                    style: TextStyle(
                      color: colors.onPrimary,
                      fontSize: AppTokens.typeCaptionSize,
                    ),
                  ),
                  const SizedBox(height: AppTokens.spacingS1),
                  Text(
                    '$activeLoans',
                    style: TextStyle(
                      color: colors.onPrimary,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                ],
              ),
            ],
          ),
        ],
      ),
    );
  }
}

class AppLoanCard extends StatelessWidget {
  const AppLoanCard({
    super.key,
    required this.reference,
    required this.title,
    required this.status,
    required this.totalPayable,
    required this.remaining,
    this.nextDue,
    this.masked = false,
    this.onTap,
  });
  final String reference, title;
  final String? nextDue;
  final AppStatusSpec status;
  final int totalPayable, remaining;
  final bool masked;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    final progress = totalPayable == 0
        ? 0.0
        : ((totalPayable - remaining) / totalPayable).clamp(0.0, 1.0);
    return Card(
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(AppTokens.radiusCard),
        child: Padding(
          padding: const EdgeInsets.all(AppTokens.spacingS4),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Container(
                    padding: const EdgeInsets.all(AppTokens.spacingS2),
                    decoration: BoxDecoration(
                      color: Theme.of(
                        context,
                      ).colorScheme.surfaceContainerHighest,
                      borderRadius: BorderRadius.circular(
                        AppTokens.radiusControl,
                      ),
                    ),
                    child: Icon(
                      title.startsWith('Item')
                          ? AppIcons.itemLoan
                          : AppIcons.loans,
                      color: Theme.of(context).colorScheme.primary,
                    ),
                  ),
                  const SizedBox(width: AppTokens.spacingS3),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          title,
                          style: Theme.of(context).textTheme.titleMedium
                              ?.copyWith(fontWeight: FontWeight.w600),
                        ),
                        Text(
                          reference,
                          style: Theme.of(context).textTheme.bodySmall
                              ?.copyWith(
                                color: Theme.of(
                                  context,
                                ).colorScheme.onSurfaceVariant,
                              ),
                        ),
                      ],
                    ),
                  ),
                  AppStatusBadge(status: status, withIcon: false),
                ],
              ),
              const SizedBox(height: AppTokens.spacingS4),
              Text(
                'Remaining balance',
                style: Theme.of(context).textTheme.bodySmall?.copyWith(
                  color: Theme.of(context).colorScheme.onSurfaceVariant,
                ),
              ),
              const SizedBox(height: AppTokens.spacingS1),
              AppFinancialAmount(value: remaining, masked: masked),
              const SizedBox(height: AppTokens.spacingS4),
              Semantics(
                label: '${(progress * 100).round()} percent repaid',
                child: LinearProgressIndicator(
                  value: progress,
                  borderRadius: BorderRadius.circular(AppTokens.radiusControl),
                  minHeight: AppTokens.spacingS1,
                ),
              ),
              const SizedBox(height: AppTokens.spacingS2),
              Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Expanded(
                    child: Text(
                      '${(progress * 100).round()}% repaid${nextDue == null ? '' : ' · Next due $nextDue'}',
                      style: Theme.of(context).textTheme.bodySmall?.copyWith(
                        color: Theme.of(context).colorScheme.onSurfaceVariant,
                      ),
                    ),
                  ),
                  if (onTap != null)
                    const Icon(AppIcons.next, size: AppTokens.iconSmall),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class AppPaymentCard extends StatelessWidget {
  const AppPaymentCard({
    super.key,
    required this.reference,
    required this.date,
    required this.method,
    required this.amount,
    required this.status,
    this.masked = false,
    this.onTap,
  });
  final String reference, date, method;
  final int amount;
  final AppStatusSpec status;
  final bool masked;
  final VoidCallback? onTap;
  @override
  Widget build(BuildContext context) => Card(
    child: InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(AppTokens.radiusCard),
      child: Padding(
        padding: const EdgeInsets.all(AppTokens.spacingS4),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        reference,
                        style: Theme.of(context).textTheme.titleSmall,
                      ),
                      const SizedBox(height: AppTokens.spacingS1),
                      Text(
                        '$date · $method',
                        style: Theme.of(context).textTheme.bodySmall?.copyWith(
                          color: Theme.of(context).colorScheme.onSurfaceVariant,
                        ),
                      ),
                    ],
                  ),
                ),
                AppStatusBadge(status: status, withIcon: false),
              ],
            ),
            const SizedBox(height: AppTokens.spacingS3),
            Row(
              children: [
                Expanded(
                  child: AppFinancialAmount(value: amount, masked: masked),
                ),
                if (onTap != null)
                  const Icon(AppIcons.next, size: AppTokens.iconSmall),
              ],
            ),
          ],
        ),
      ),
    ),
  );
}

class AppScheduleEntry {
  const AppScheduleEntry({
    required this.reference,
    required this.number,
    required this.dueDate,
    required this.amount,
    required this.paid,
    required this.status,
  });
  final String reference, dueDate;
  final int number, amount, paid;
  final AppStatusSpec status;
}

class AppPaymentSchedule extends StatelessWidget {
  const AppPaymentSchedule({
    super.key,
    required this.entries,
    this.masked = false,
  });
  final List<AppScheduleEntry> entries;
  final bool masked;
  @override
  Widget build(BuildContext context) => LayoutBuilder(
    builder: (context, constraints) {
      if (constraints.maxWidth >= AppTokens.breakpointMedium) {
        return SingleChildScrollView(
          scrollDirection: Axis.horizontal,
          child: DataTable(
            columns: const [
              DataColumn(label: Text('Installment')),
              DataColumn(label: Text('Due date')),
              DataColumn(label: Text('Amount'), numeric: true),
              DataColumn(label: Text('Paid'), numeric: true),
              DataColumn(label: Text('Status')),
            ],
            rows: entries
                .map(
                  (entry) => DataRow(
                    cells: [
                      DataCell(Text('${entry.number}')),
                      DataCell(Text(entry.dueDate)),
                      DataCell(Text(appMoney(entry.amount, masked: masked))),
                      DataCell(Text(appMoney(entry.paid, masked: masked))),
                      DataCell(AppStatusBadge(status: entry.status)),
                    ],
                  ),
                )
                .toList(),
          ),
        );
      }
      return Column(
        children: [
          for (final entry in entries)
            Padding(
              padding: const EdgeInsets.only(bottom: AppTokens.spacingS3),
              child: AppCard(
                compact: true,
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Expanded(
                          child: Text(
                            'Installment ${entry.number}',
                            style: Theme.of(context).textTheme.titleSmall,
                          ),
                        ),
                        AppStatusBadge(status: entry.status, withIcon: false),
                      ],
                    ),
                    const SizedBox(height: AppTokens.spacingS2),
                    Text(
                      entry.dueDate,
                      style: Theme.of(context).textTheme.bodySmall,
                    ),
                    const SizedBox(height: AppTokens.spacingS2),
                    AppFinancialSummary(
                      masked: masked,
                      rows: [
                        (label: 'Amount due', value: entry.amount),
                        (label: 'Paid', value: entry.paid),
                        (label: 'Remaining', value: entry.amount - entry.paid),
                      ],
                    ),
                  ],
                ),
              ),
            ),
        ],
      );
    },
  );
}

class AppTimelineEvent {
  const AppTimelineEvent({
    required this.title,
    required this.subtitle,
    required this.remarks,
  });
  final String title, subtitle, remarks;
}

class AppApprovalTimeline extends StatelessWidget {
  const AppApprovalTimeline({super.key, required this.events});
  final List<AppTimelineEvent> events;
  @override
  Widget build(BuildContext context) => Column(
    children: [
      for (final event in events)
        Padding(
          padding: const EdgeInsets.only(bottom: AppTokens.spacingS4),
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Icon(
                AppIcons.success,
                color: Theme.of(context).colorScheme.primary,
                size: AppTokens.iconDefault,
              ),
              const SizedBox(width: AppTokens.spacingS3),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      event.title,
                      style: Theme.of(context).textTheme.titleSmall,
                    ),
                    const SizedBox(height: AppTokens.spacingS1),
                    Text(
                      event.subtitle,
                      style: Theme.of(context).textTheme.bodySmall?.copyWith(
                        color: Theme.of(context).colorScheme.onSurfaceVariant,
                      ),
                    ),
                    if (event.remarks.isNotEmpty)
                      Text(
                        event.remarks,
                        style: Theme.of(context).textTheme.bodySmall,
                      ),
                  ],
                ),
              ),
            ],
          ),
        ),
    ],
  );
}
