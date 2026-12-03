import { it, expect } from "vitest";
import { quoteDailyLoan } from "./loan-preview";
import type { LoanPlan } from "./lending-repository";
const plan: LoanPlan = {
  id: "plan",
  name: "45 days",
  interestKind: "flat_percent",
  interestValue: 10,
  termDays: 45,
  installments: 45,
  active: true,
  version: 1,
};
it("uses whole-term interest once and reconciles the last daily installment", () => {
  const quote = quoteDailyLoan(2000000, plan);
  expect(quote).toEqual({
    principal: 2000000,
    interest: 200000,
    total: 2200000,
    daily: 48888,
    final: 48928,
    days: 45,
  });
  expect(quote.daily * 44 + quote.final).toBe(quote.total);
});
it("supports an owner-entered fixed interest amount in centavos", () =>
  expect(
    quoteDailyLoan(2000000, {
      ...plan,
      interestKind: "fixed_amount",
      interestValue: 200000,
    }).total,
  ).toBe(2200000));
it("rejects amounts that cannot form a valid daily schedule", () => {
  expect(() => quoteDailyLoan(0, plan)).toThrow();
  expect(() => quoteDailyLoan(1, plan)).toThrow();
});
