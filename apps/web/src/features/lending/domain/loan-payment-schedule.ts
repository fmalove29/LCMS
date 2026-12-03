import type { LiveLoan, LivePayment } from "./lending-repository";

/** Display projection of committed allocations. It never posts or reallocates money. */
export function installmentSettlementStatus(
  amount: number,
  paid: number,
): "Paid" | "PartiallyPaid" | "Unpaid" {
  return paid === amount ? "Paid" : paid > 0 ? "PartiallyPaid" : "Unpaid";
}

export function loanPaymentSchedule(
  loan: Pick<LiveLoan, "id" | "schedule" | "loanStatus">,
  payments: readonly Pick<LivePayment, "status" | "allocations">[],
  asOf: string,
) {
  const paidByInstallment = new Map<string, number>();
  for (const payment of payments) {
    if (payment.status !== "Posted") continue;
    for (const allocation of payment.allocations) {
      if (allocation.loanId !== loan.id) continue;
      paidByInstallment.set(
        allocation.installmentId,
        (paidByInstallment.get(allocation.installmentId) ?? 0) +
          allocation.amount,
      );
    }
  }
  return loan.schedule.map((installment) => {
    const paid = paidByInstallment.get(installment.id) ?? 0;
    const balance = installment.amount - paid;
    return {
      ...installment,
      paid,
      balance,
      paymentStatus:
        loan.loanStatus === null
          ? ("NotReleased" as const)
          : installmentSettlementStatus(installment.amount, paid),
      delinquency:
        loan.loanStatus === null || balance === 0
          ? null
          : installment.dueDate < asOf
            ? ("Overdue" as const)
            : installment.dueDate === asOf
              ? ("DueToday" as const)
              : ("Current" as const),
    };
  });
}
