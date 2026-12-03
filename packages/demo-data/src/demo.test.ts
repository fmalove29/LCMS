import { describe, it, expect } from "vitest";
import {
  createDemoState,
  metrics,
  totalPayable,
  installmentBalance,
  createLoan,
  submitLoan,
  decideLoan,
  releaseLoan,
  createPayment,
  postPayment,
  reversePayment,
  loanBalance,
  scheduleRows,
} from "./index";

describe("deterministic demonstration accounting", () => {
  it("reconciles schedules, payments, customers and dashboard balances", () => {
    const state = createDemoState();
    expect(createDemoState()).toEqual(state);
    for (const loan of state.loans) {
      expect(totalPayable(loan)).toBe(loan.principal + loan.interest);
      expect(
        loan.schedule.every((s) => installmentBalance(state, s) >= 0),
      ).toBe(true);
      expect(state.customers.some((c) => c.id === loan.customerId)).toBe(true);
    }
    expect(metrics(state).outstanding).toBe(
      scheduleRows(state).reduce((sum, s) => sum + s.balance, 0),
    );
    expect(
      state.payments.every(
        (p) => p.amount === p.allocations.reduce((sum, a) => sum + a.amount, 0),
      ),
    ).toBe(true);
  });
  it("supports create, submit, approve, release, allocate, post and reverse", () => {
    const state = createDemoState();
    const loan = createLoan(state, {
      customerId: state.customers[0].id,
      type: "Cash",
      principal: 1000001,
      installments: 3,
      firstDueDate: "2026-12-01",
      remarks: "Test demo",
    });
    expect(totalPayable(loan)).toBe(1030001);
    expect(() =>
      releaseLoan(state, loan.id, {
        date: state.asOf,
        method: "Cash",
        reference: "Demo",
        remarks: "",
      }),
    ).toThrow();
    submitLoan(state, loan.id);
    decideLoan(state, loan.id, "Approved", "Demo");
    releaseLoan(state, loan.id, {
      date: state.asOf,
      method: "Cash",
      reference: "DEMO",
      remarks: "",
    });
    const before = loanBalance(state, loan),
      amount = loan.schedule[0].amount;
    const payment = createPayment(state, {
      customerId: loan.customerId,
      amount,
      date: state.asOf,
      method: "Cash",
      reference: "DEMO",
      receivedBy: "Test",
      remarks: "",
      allocations: [
        { loanId: loan.id, installmentId: loan.schedule[0].id, amount },
      ],
    });
    expect(loanBalance(state, loan)).toBe(before);
    postPayment(state, payment.id);
    expect(loanBalance(state, loan)).toBe(before - amount);
    expect(() => postPayment(state, payment.id)).toThrow();
    expect(() => reversePayment(state, payment.id, "")).toThrow();
    reversePayment(state, payment.id, "Demo correction");
    expect(loanBalance(state, loan)).toBe(before);
  });
  it("rejects invalid status changes and requires revision/rejection remarks", () => {
    const state = createDemoState(),
      loan = state.loans.find((l) => l.approvalStatus === "ForReview")!;
    expect(() => decideLoan(state, loan.id, "Rejected", "")).toThrow();
    decideLoan(state, loan.id, "Open", "Please attach a sample document.");
    expect(loan.approvalStatus).toBe("Open");
    expect(() => decideLoan(state, loan.id, "Approved", "")).toThrow();
  });
  it("rejects overallocations and cross-customer allocations", () => {
    const state = createDemoState(),
      loan = state.loans[0],
      item = loan.schedule[2];
    expect(() =>
      createPayment(state, {
        customerId: state.customers[1].id,
        amount: 1,
        date: state.asOf,
        method: "Cash",
        reference: "",
        receivedBy: "Test",
        remarks: "",
        allocations: [{ loanId: loan.id, installmentId: item.id, amount: 1 }],
      }),
    ).toThrow();
    expect(() =>
      createPayment(state, {
        customerId: loan.customerId,
        amount: item.amount + 1,
        date: state.asOf,
        method: "Cash",
        reference: "",
        receivedBy: "Test",
        remarks: "",
        allocations: [
          { loanId: loan.id, installmentId: item.id, amount: item.amount + 1 },
        ],
      }),
    ).toThrow();
  });
});
