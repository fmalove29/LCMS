import { it, expect } from "vitest";
import { loanPaymentSchedule } from "./loan-payment-schedule";
import type { LiveLoan, LivePayment } from "./lending-repository";
const loan: Pick<LiveLoan, "id" | "schedule" | "loanStatus"> = {
  id: "loan-a",
  loanStatus: "Active",
  schedule: [
    { id: "day-1", number: 1, dueDate: "2026-12-04", amount: 13333 },
    { id: "day-2", number: 2, dueDate: "2026-12-05", amount: 13333 },
    { id: "day-3", number: 3, dueDate: "2026-12-06", amount: 13333 },
    { id: "day-4", number: 4, dueDate: "2026-12-07", amount: 13333 },
  ],
};
const payment: Pick<LivePayment, "status" | "allocations"> = {
  status: "Posted",
  allocations: [
    { loanId: "loan-a", installmentId: "day-1", amount: 13333 },
    { loanId: "loan-a", installmentId: "day-2", amount: 13333 },
  ],
};
it("marks two 133.33 installments paid from a posted 266.66 allocation", () => {
  const rows = loanPaymentSchedule(loan, [payment], "2026-12-06");
  expect(rows.map((r) => [r.paid, r.balance, r.paymentStatus])).toEqual([
    [13333, 0, "Paid"],
    [13333, 0, "Paid"],
    [0, 13333, "Unpaid"],
    [0, 13333, "Unpaid"],
  ]);
  expect(rows.map((r) => r.delinquency)).toEqual([
    null,
    null,
    "DueToday",
    "Current",
  ]);
});
it("sums multiple posted payments and keeps partial settlement separate from overdue", () => {
  const rows = loanPaymentSchedule(
    loan,
    [
      {
        status: "Posted",
        allocations: [
          { loanId: "loan-a", installmentId: "day-1", amount: 5000 },
        ],
      },
      {
        status: "Posted",
        allocations: [
          { loanId: "loan-a", installmentId: "day-1", amount: 5000 },
        ],
      },
    ],
    "2026-12-06",
  );
  expect(rows[0]).toMatchObject({
    paid: 10000,
    balance: 3333,
    paymentStatus: "PartiallyPaid",
    delinquency: "Overdue",
  });
  expect(rows[1]).toMatchObject({
    paid: 0,
    paymentStatus: "Unpaid",
    delinquency: "Overdue",
  });
});
it("ignores pending, reversed and other-loan allocations", () => {
  const rows = loanPaymentSchedule(
    loan,
    [
      { ...payment, status: "Pending" },
      { ...payment, status: "Reversed" },
      {
        status: "Posted",
        allocations: [
          { loanId: "other-loan", installmentId: "day-1", amount: 13333 },
        ],
      },
    ],
    "2026-12-06",
  );
  expect(rows.every((r) => r.paid === 0 && r.paymentStatus === "Unpaid")).toBe(
    true,
  );
});
it("restores the displayed balance after posting is reversed", () => {
  expect(
    loanPaymentSchedule(loan, [payment], "2026-12-06")[0].paymentStatus,
  ).toBe("Paid");
  expect(
    loanPaymentSchedule(
      loan,
      [{ ...payment, status: "Reversed" }],
      "2026-12-06",
    )[0],
  ).toMatchObject({ paid: 0, balance: 13333, paymentStatus: "Unpaid" });
});
it("keeps provisional schedules distinct from released obligations", () => {
  const rows = loanPaymentSchedule(
    { ...loan, loanStatus: null },
    [],
    "2026-12-30",
  );
  expect(
    rows.every(
      (r) => r.paymentStatus === "NotReleased" && r.delinquency === null,
    ),
  ).toBe(true);
});
