import type { LoanPlan } from "./lending-repository";
/** Display quote only. SQL remains authoritative and snapshots the selected plan. */
export function quoteDailyLoan(principal: number, plan: LoanPlan) {
  if (!Number.isSafeInteger(principal) || principal <= 0)
    throw new Error("Enter a positive principal.");
  const interest =
    plan.interestKind === "fixed_amount"
      ? plan.interestValue
      : Number(
          (BigInt(principal) * BigInt(Math.round(plan.interestValue * 10000)) +
            500000n) /
            1000000n,
        );
  const total = principal + interest;
  if (!Number.isSafeInteger(total) || total < plan.termDays)
    throw new Error("The total must support a positive amount each day.");
  const daily = Math.floor(total / plan.termDays);
  return {
    principal,
    interest,
    total,
    daily,
    final: total - daily * (plan.termDays - 1),
    days: plan.termDays,
  };
}
