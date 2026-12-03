class DemoCustomer {
  const DemoCustomer({
    required this.id,
    required this.name,
    required this.mobile,
    required this.email,
    required this.creditLimit,
    required this.accountStatus,
  });
  final String id, name, mobile, email, accountStatus;
  final int creditLimit;
}

class DemoInstallment {
  const DemoInstallment({
    required this.id,
    required this.number,
    required this.dueDate,
    required this.amount,
  });
  final String id, dueDate;
  final int number, amount;
}

class DemoHistoryEvent {
  const DemoHistoryEvent({
    required this.action,
    required this.actor,
    required this.date,
    required this.remarks,
  });
  final String action, actor, date, remarks;
}

class DemoLoanItem {
  const DemoLoanItem({
    required this.productId,
    required this.quantity,
    required this.unitPrice,
  });
  final String productId;
  final int quantity, unitPrice;
}

class DemoLoan {
  const DemoLoan({
    required this.id,
    required this.customerId,
    required this.type,
    required this.principal,
    required this.interest,
    required this.approvalStatus,
    required this.loanStatus,
    required this.schedule,
    required this.history,
    required this.items,
    required this.ratePeriod,
    this.planName = '',
    this.remarks = '',
  });
  final String id,
      customerId,
      type,
      approvalStatus,
      ratePeriod,
      planName,
      remarks;
  final String? loanStatus;
  final int principal, interest;
  final List<DemoInstallment> schedule;
  final List<DemoHistoryEvent> history;
  final List<DemoLoanItem> items;
  int get totalPayable =>
      schedule.fold(0, (total, installment) => total + installment.amount);
}

class DemoAllocation {
  const DemoAllocation({
    required this.loanId,
    required this.installmentId,
    required this.amount,
  });
  final String loanId, installmentId;
  final int amount;
}

class DemoPayment {
  const DemoPayment({
    required this.id,
    required this.customerId,
    required this.date,
    required this.amount,
    required this.method,
    required this.status,
    required this.allocations,
    this.reference = '',
    this.remarks = '',
    this.reversalReason,
  });
  final String id, customerId, date, method, status, reference, remarks;
  final String? reversalReason;
  final int amount;
  final List<DemoAllocation> allocations;
}

class DemoProduct {
  const DemoProduct({
    required this.id,
    required this.name,
    required this.brand,
    required this.price,
  });
  final String id, name, brand;
  final int price;
}

class DemoNotification {
  const DemoNotification({
    required this.id,
    required this.title,
    required this.description,
    required this.date,
  });
  final String id, title, description, date;
}

class DemoSnapshot {
  const DemoSnapshot({
    required this.asOf,
    required this.customers,
    required this.loans,
    required this.payments,
    required this.products,
    required this.notifications,
  });
  final String asOf;
  final List<DemoCustomer> customers;
  final List<DemoLoan> loans;
  final List<DemoPayment> payments;
  final List<DemoProduct> products;
  final List<DemoNotification> notifications;
  int paidFor(String installmentId) => payments
      .where((payment) => payment.status == 'Posted')
      .expand((payment) => payment.allocations)
      .where((allocation) => allocation.installmentId == installmentId)
      .fold(0, (total, allocation) => total + allocation.amount);
  int installmentBalance(DemoInstallment installment) =>
      installment.amount - paidFor(installment.id);
  int loanBalance(DemoLoan loan) => loan.schedule.fold(
    0,
    (total, installment) => total + installmentBalance(installment),
  );
  List<DemoLoan> loansFor(String customerId) => loans
      .where((loan) => loan.customerId == customerId && loan.loanStatus != null)
      .toList();
  List<DemoPayment> paymentsFor(String customerId) =>
      payments.where((payment) => payment.customerId == customerId).toList();
  int balanceFor(String customerId) =>
      loansFor(customerId).fold(0, (total, loan) => total + loanBalance(loan));
  int totalPaidFor(String customerId) => paymentsFor(customerId)
      .where((payment) => payment.status == 'Posted')
      .fold(
        0,
        (total, payment) =>
            total +
            payment.allocations.fold(
              0,
              (subtotal, allocation) => subtotal + allocation.amount,
            ),
      );
  ({DemoLoan loan, DemoInstallment installment})? nextPayment(
    String customerId,
  ) {
    final outstanding =
        loansFor(customerId)
            .expand(
              (loan) => loan.schedule
                  .where((installment) => installmentBalance(installment) > 0)
                  .map((installment) => (loan: loan, installment: installment)),
            )
            .toList()
          ..sort(
            (a, b) => a.installment.dueDate.compareTo(b.installment.dueDate),
          );
    return outstanding.isEmpty ? null : outstanding.first;
  }

  DemoSnapshot empty() => DemoSnapshot(
    asOf: asOf,
    customers: customers,
    loans: const [],
    payments: const [],
    products: products,
    notifications: notifications,
  );
}
