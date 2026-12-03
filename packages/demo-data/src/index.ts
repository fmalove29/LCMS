import seed from "../seed.json";

export type ApprovalStatus =
  "Open" | "ForReview" | "Approved" | "Rejected" | "Cancelled";
export type LoanStatus = "Active" | "Completed" | "WrittenOff";
export type PaymentStatus = "Pending" | "Posted" | "Reversed";
export type Customer = (typeof seed.customers)[number];
export type Product = (typeof seed.products)[number];
export type Installment = (typeof seed.loans)[number]["schedule"][number];
export type Allocation = (typeof seed.payments)[number]["allocations"][number];
export type HistoryEvent = {
  action: string;
  actor: string;
  date: string;
  remarks: string;
};
export type Loan = Omit<
  (typeof seed.loans)[number],
  "approvalStatus" | "loanStatus" | "history"
> & {
  approvalStatus: ApprovalStatus;
  loanStatus: LoanStatus | null;
  history: HistoryEvent[];
};
export type Payment = Omit<
  (typeof seed.payments)[number],
  "status" | "reversalReason"
> & {
  status: PaymentStatus;
  reversalReason: string | null;
};
export type DemoFollowUp = {
  id: string;
  installmentId: string;
  date: string;
  method: string;
  remarks: string;
  promiseDate: string;
  promiseAmount: number;
};
export type DemoState = Omit<typeof seed, "loans" | "payments"> & {
  loans: Loan[];
  payments: Payment[];
  followUps: DemoFollowUp[];
};
export const createDemoState = (): DemoState =>
  ({ ...structuredClone(seed), followUps: [] }) as DemoState;
export const money = (centavos: number, masked = false) =>
  masked
    ? "₱ ••••••"
    : new Intl.NumberFormat("en-PH", {
        style: "currency",
        currency: "PHP",
      }).format(centavos / 100);
export const shortDate = (value: string) =>
  new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Manila",
  }).format(new Date(value.length === 10 ? `${value}T00:00:00+08:00` : value));
export const totalPayable = (loan: Loan) =>
  loan.schedule.reduce((sum, item) => sum + item.amount, 0);
export const installmentPaid = (state: DemoState, id: string) =>
  state.payments
    .filter((p) => p.status === "Posted")
    .flatMap((p) => p.allocations)
    .filter((a) => a.installmentId === id)
    .reduce((sum, a) => sum + a.amount, 0);
export const installmentBalance = (state: DemoState, item: Installment) =>
  item.amount - installmentPaid(state, item.id);
export const loanBalance = (state: DemoState, loan: Loan) =>
  loan.schedule.reduce((sum, item) => sum + installmentBalance(state, item), 0);
export const customerLoans = (state: DemoState, id: string) =>
  state.loans.filter((l) => l.customerId === id && l.loanStatus !== null);
export const customerBalance = (state: DemoState, id: string) =>
  customerLoans(state, id).reduce((sum, l) => sum + loanBalance(state, l), 0);
export const scheduleRows = (state: DemoState) =>
  state.loans
    .filter((l) => l.loanStatus !== null)
    .flatMap((loan) =>
      loan.schedule.map((item) => ({
        ...item,
        loan,
        customer: state.customers.find((c) => c.id === loan.customerId)!,
        paid: installmentPaid(state, item.id),
        balance: installmentBalance(state, item),
        delinquency:
          installmentBalance(state, item) === 0
            ? "Current"
            : item.dueDate < state.asOf
              ? "Overdue"
              : item.dueDate === state.asOf
                ? "DueToday"
                : "Current",
      })),
    );
export function metrics(state: DemoState) {
  const rows = scheduleRows(state);
  return {
    outstanding: state.loans
      .filter((l) => l.loanStatus !== null)
      .reduce((sum, l) => sum + loanBalance(state, l), 0),
    collections: state.payments
      .filter(
        (p) =>
          p.status === "Posted" && p.date.startsWith(state.asOf.slice(0, 7)),
      )
      .reduce(
        (sum, p) => sum + p.allocations.reduce((s, a) => s + a.amount, 0),
        0,
      ),
    activeCustomers: state.customers.filter((c) =>
      customerLoans(state, c.id).some((l) => loanBalance(state, l) > 0),
    ).length,
    activeLoans: state.loans.filter(
      (l) => l.loanStatus === "Active" && loanBalance(state, l) > 0,
    ).length,
    pending: state.loans.filter((l) => l.approvalStatus === "ForReview").length,
    overdue: rows
      .filter((s) => s.dueDate < state.asOf)
      .reduce((sum, s) => sum + s.balance, 0),
    expectedToday: rows
      .filter((s) => s.dueDate === state.asOf)
      .reduce((sum, s) => sum + s.amount, 0),
    collectedToday: state.payments
      .filter((p) => p.status === "Posted" && p.date === state.asOf)
      .reduce(
        (sum, p) => sum + p.allocations.reduce((s, a) => s + a.amount, 0),
        0,
      ),
  };
}
export function collectionSeries(state: DemoState) {
  const end = new Date(`${state.asOf.slice(0, 7)}-01T00:00:00Z`);
  const months = Array.from({ length: 6 }, (_, i) =>
    new Date(Date.UTC(end.getUTCFullYear(), end.getUTCMonth() - 5 + i, 1))
      .toISOString()
      .slice(0, 7),
  );
  return months.map((month) => ({
    month: new Intl.DateTimeFormat("en", {
      month: "short",
      timeZone: "UTC",
    }).format(new Date(`${month}-01T00:00:00Z`)),
    expected:
      scheduleRows(state)
        .filter((s) => s.dueDate.startsWith(month))
        .reduce((s, a) => s + a.amount, 0) / 100,
    collected:
      state.payments
        .filter((p) => p.status === "Posted" && p.date.startsWith(month))
        .reduce(
          (s, a) => s + a.allocations.reduce((n, b) => n + b.amount, 0),
          0,
        ) / 100,
  }));
}

const requireLoan = (state: DemoState, id: string) => {
  const loan = state.loans.find((l) => l.id === id);
  if (!loan) throw Error("Select an existing demo loan.");
  return loan;
};
const history = (state: DemoState, loan: Loan, action: string, remarks = "") =>
  loan.history.push({
    action,
    actor: "Demo Administrator",
    date: `${state.asOf}T10:30:00+08:00`,
    remarks,
  });
const nextId = (prefix: string, length: number) =>
  `${prefix}-2026-${String(length + 1).padStart(6, "0")}`;
export function createCustomer(
  state: DemoState,
  input: Omit<Customer, "id" | "name">,
): Customer {
  if (!input.firstName.trim() || !input.lastName.trim())
    throw Error("Customer name is required.");
  if (state.customers.some((c) => c.username === input.username))
    throw Error("Choose another demonstration username.");
  const customer = {
    ...input,
    id: `CUS-${String(state.customers.length + 1).padStart(4, "0")}`,
    name: `${input.firstName.trim()} ${input.lastName.trim()}`,
  };
  state.customers.push(customer);
  return customer;
}
export function createLoan(
  state: DemoState,
  input: {
    customerId: string;
    type: "Cash" | "Item";
    principal: number;
    installments: number;
    firstDueDate: string;
    remarks: string;
    items?: Loan["items"];
  },
): Loan {
  if (!state.customers.some((c) => c.id === input.customerId))
    throw Error("Please select an enrolled demo customer.");
  if (!Number.isSafeInteger(input.principal) || input.principal <= 0)
    throw Error("Principal amount must be greater than zero.");
  if (
    !Number.isInteger(input.installments) ||
    input.installments < 1 ||
    input.installments > 24
  )
    throw Error("Choose 1 to 24 installments.");
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(input.firstDueDate) ||
    !Number.isFinite(Date.parse(input.firstDueDate))
  )
    throw Error("Choose a valid first due date.");
  const id = nextId("LA", state.loans.length),
    interest = Math.round((input.principal * 3) / 100),
    total = input.principal + interest;
  const schedule = Array.from({ length: input.installments }, (_, i) => {
    const date = new Date(`${input.firstDueDate}T00:00:00Z`);
    date.setUTCDate(date.getUTCDate() + i * 14);
    return {
      id: `${id}-I${i + 1}`,
      number: i + 1,
      dueDate: date.toISOString().slice(0, 10),
      amount:
        Math.floor(total / input.installments) +
        (i === input.installments - 1 ? total % input.installments : 0),
    };
  });
  const loan: Loan = {
    id,
    customerId: input.customerId,
    type: input.type,
    principal: input.principal,
    interest,
    fees: 0,
    discount: 0,
    downPayment: 0,
    rateBasisPoints: 300,
    ratePeriod: "per loan term",
    frequency: "Every 14 days (demo)",
    createdAt: state.asOf,
    approvalStatus: "Open",
    loanStatus: null,
    releaseDate: null,
    releaseMethod: null,
    remarks: input.remarks,
    items: input.items ?? [],
    schedule,
    history: [],
  };
  history(
    state,
    loan,
    "Application created",
    "Demo flat charge: 3% per whole loan term.",
  );
  state.loans.unshift(loan);
  return loan;
}
export function submitLoan(state: DemoState, id: string) {
  const loan = requireLoan(state, id);
  if (loan.approvalStatus !== "Open")
    throw Error("Only open applications can be submitted.");
  loan.approvalStatus = "ForReview";
  history(state, loan, "Submitted for review");
}
export function previewLoan(
  state: DemoState,
  input: Parameters<typeof createLoan>[1],
) {
  return createLoan(structuredClone(state), input);
}
export function merchandiseSubtotal(
  state: DemoState,
  items: { productId: string; quantity: number }[],
) {
  return items.reduce((sum, item) => {
    const product = state.products.find((p) => p.id === item.productId);
    if (!product || !Number.isInteger(item.quantity) || item.quantity < 1)
      throw Error("Choose a product and a positive quantity.");
    return sum + product.price * item.quantity;
  }, 0);
}
export function updateOpenLoan(
  state: DemoState,
  id: string,
  input: Parameters<typeof createLoan>[1],
) {
  const previous = requireLoan(state, id);
  if (previous.approvalStatus !== "Open")
    throw Error("Only open demonstration applications can be edited.");
  const generated = createLoan(state, input),
    events = previous.history;
  state.loans = state.loans.filter((l) => l !== generated);
  Object.assign(previous, {
    ...generated,
    id: previous.id,
    schedule: generated.schedule.map((s) => ({
      ...s,
      id: s.id.replace(generated.id, previous.id),
    })),
    history: events,
  });
  history(state, previous, "Draft updated");
  return previous;
}
export function decideLoan(
  state: DemoState,
  id: string,
  decision: "Approved" | "Rejected" | "Open",
  remarks: string,
) {
  const loan = requireLoan(state, id);
  if (loan.approvalStatus !== "ForReview")
    throw Error("This application is no longer awaiting review.");
  if (decision !== "Approved" && !remarks.trim())
    throw Error("Please enter remarks for this decision.");
  loan.approvalStatus = decision;
  history(
    state,
    loan,
    decision === "Open" ? "Returned for revision" : decision,
    remarks,
  );
}
export function releaseLoan(
  state: DemoState,
  id: string,
  input: { date: string; method: string; reference: string; remarks: string },
) {
  const loan = requireLoan(state, id);
  if (loan.approvalStatus !== "Approved" || loan.loanStatus)
    throw Error("Select an approved application that has not been released.");
  if (!input.date || !input.method || !input.reference.trim())
    throw Error("Release date, method and reference are required.");
  loan.loanStatus = "Active";
  loan.releaseDate = input.date;
  loan.releaseMethod = input.method;
  history(
    state,
    loan,
    "Loan released",
    `${input.reference} · ${input.remarks}`,
  );
}
function validateAllocations(state: DemoState, payment: Payment) {
  if (!Number.isSafeInteger(payment.amount) || payment.amount <= 0)
    throw Error("Payment amount must be greater than zero.");
  if (!payment.allocations.length)
    throw Error("Allocate the payment to at least one installment.");
  const unique = new Set<string>();
  let sum = 0;
  for (const allocation of payment.allocations) {
    const loan = requireLoan(state, allocation.loanId),
      item = loan.schedule.find((s) => s.id === allocation.installmentId);
    if (
      loan.loanStatus !== "Active" ||
      loan.customerId !== payment.customerId ||
      !item
    )
      throw Error("Please select an active loan belonging to this customer.");
    if (
      unique.has(item.id) ||
      !Number.isSafeInteger(allocation.amount) ||
      allocation.amount <= 0 ||
      allocation.amount > installmentBalance(state, item)
    )
      throw Error("An allocation exceeds the remaining installment balance.");
    unique.add(item.id);
    sum += allocation.amount;
  }
  if (sum !== payment.amount)
    throw Error("Allocate the full payment amount before posting.");
}
export function createPayment(
  state: DemoState,
  input: Omit<Payment, "id" | "status" | "reversalReason">,
): Payment {
  const payment: Payment = {
    ...input,
    id: nextId("PAY", state.payments.length),
    status: "Pending",
    reversalReason: null,
  };
  validateAllocations(state, payment);
  state.payments.unshift(payment);
  return payment;
}
export function postPayment(state: DemoState, id: string) {
  const payment = state.payments.find((p) => p.id === id);
  if (!payment || payment.status !== "Pending")
    throw Error("Only pending payments can be posted.");
  validateAllocations(state, payment);
  payment.status = "Posted";
  for (const allocation of payment.allocations) {
    const loan = requireLoan(state, allocation.loanId);
    if (loanBalance(state, loan) === 0) loan.loanStatus = "Completed";
    history(state, loan, "Payment posted", payment.id);
  }
}
export function updatePendingPayment(
  state: DemoState,
  id: string,
  input: Omit<Payment, "id" | "status" | "reversalReason">,
) {
  const payment = state.payments.find((p) => p.id === id);
  if (!payment || payment.status !== "Pending")
    throw Error("Posted or reversed payments are read-only.");
  const candidate = {
    ...input,
    id,
    status: "Pending" as const,
    reversalReason: null,
  };
  validateAllocations(state, candidate);
  Object.assign(payment, candidate);
  return payment;
}
export function reversePayment(state: DemoState, id: string, reason: string) {
  const payment = state.payments.find((p) => p.id === id);
  if (!payment || payment.status !== "Posted")
    throw Error("Only posted payments can be reversed.");
  if (!reason.trim()) throw Error("A reversal reason is required.");
  payment.status = "Reversed";
  payment.reversalReason = reason;
  for (const allocation of payment.allocations) {
    const loan = requireLoan(state, allocation.loanId);
    if (loan.loanStatus === "Completed") loan.loanStatus = "Active";
    history(state, loan, "Payment reversed", `${payment.id} · ${reason}`);
  }
}
