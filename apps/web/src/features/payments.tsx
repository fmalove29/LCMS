"use client";
import * as React from "react";
import Link from "../layout/route-link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AppPageHeader,
  AppButton,
  AppCard,
  AppDataTable,
  AppInput,
  AppSelect,
  AppTextArea,
  AppCombobox,
  AppFinancialAmount,
  AppFinancialSummary,
  AppStatusBadge,
  AppDialog,
  AppStatePanel,
  AppCheckbox,
} from "@lendflow/react-ui";
import {
  scheduleRows,
  customerBalance,
  createPayment,
  updatePendingPayment,
  postPayment,
  reversePayment,
  shortDate,
  money,
  type Payment,
  type Allocation,
} from "@lendflow/demo-data";
import { useDemo } from "../demo/provider";
import {
  DemoBanner,
  RouteButton,
  PersonCell,
  useDemoAction,
  downloadDemoText,
} from "./common";

export function PaymentsPage() {
  const { state } = useDemo(),
    router = useRouter(),
    data = state.payments.map((p) => ({
      ...p,
      name: state.customers.find((c) => c.id === p.customerId)!.name,
      loans: [...new Set(p.allocations.map((a) => a.loanId))].join(", "),
    }));
  return (
    <>
      <AppPageHeader
        eyebrow="Payments / History"
        title="Payment History"
        description="Review demonstration receipts, allocations, and reversal history."
        actions={
          <RouteButton href="/payments/record" icon="Plus">
            Record payment
          </RouteButton>
        }
      />
      <AppCard>
        <AppDataTable
          data={data}
          searchLabel="Search payments"
          filterKey="status"
          filterOptions={["Pending", "Posted", "Reversed"]}
          onView={(p) => router.push(`/payments/record?id=${p.id}`)}
          columns={[
            {
              key: "id",
              label: "Payment reference",
              render: (p) => (
                <Link
                  className="record-link"
                  href={`/payments/record?id=${p.id}`}
                >
                  {p.id}
                </Link>
              ),
            },
            {
              key: "date",
              label: "Payment date",
              render: (p) => shortDate(p.date),
            },
            {
              key: "name",
              label: "Customer",
              render: (p) => <PersonCell name={p.name} id={p.customerId} />,
            },
            { key: "loans", label: "Loan reference" },
            { key: "method", label: "Method" },
            {
              key: "amount",
              label: "Amount",
              numeric: true,
              render: (p) => <AppFinancialAmount value={p.amount} />,
            },
            {
              key: "status",
              label: "Status",
              render: (p) => (
                <AppStatusBadge namespace="payment" code={p.status} />
              ),
            },
          ]}
        />
      </AppCard>
    </>
  );
}

export function PaymentRecordPage() {
  const { state } = useDemo(),
    query = useSearchParams(),
    router = useRouter(),
    existing = state.payments.find((p) => p.id === query.get("id")),
    { run, busy } = useDemoAction(),
    [customerId, setCustomerId] = React.useState(
      existing?.customerId ?? query.get("customer") ?? "",
    ),
    [amount, setAmount] = React.useState(
      existing ? (existing.amount / 100).toFixed(2) : "",
    ),
    [date, setDate] = React.useState(existing?.date ?? state.asOf),
    [method, setMethod] = React.useState(existing?.method ?? "Cash"),
    [reference, setReference] = React.useState(existing?.reference ?? ""),
    [remarks, setRemarks] = React.useState(existing?.remarks ?? ""),
    [allocationValues, setAllocationValues] = React.useState<
      Record<string, string>
    >(
      Object.fromEntries(
        existing?.allocations.map((a) => [
          a.installmentId,
          (a.amount / 100).toFixed(2),
        ]) ?? [],
      ),
    ),
    [postOpen, setPostOpen] = React.useState(false),
    [reverseOpen, setReverseOpen] = React.useState(false),
    [reason, setReason] = React.useState(""),
    [reasonError, setReasonError] = React.useState(""),
    [receiptOpen, setReceiptOpen] = React.useState(false);
  const readOnly = Boolean(existing && existing.status !== "Pending"),
    customer = state.customers.find((c) => c.id === customerId),
    paymentAmount = Math.round((Number(amount) || 0) * 100),
    allRows = scheduleRows(state).filter((s) => s.customer.id === customerId),
    rows = readOnly
      ? allRows.filter((s) =>
          existing!.allocations.some((a) => a.installmentId === s.id),
        )
      : allRows.filter((s) => s.loan.loanStatus === "Active" && s.balance > 0),
    allocated = Object.values(allocationValues).reduce(
      (sum, v) => sum + Math.round((Number(v) || 0) * 100),
      0,
    ),
    balance = customerId ? customerBalance(state, customerId) : 0;
  function autoAllocate() {
    let remaining = paymentAmount;
    const values: Record<string, string> = {};
    for (const row of [...rows].sort((a, b) =>
      a.dueDate.localeCompare(b.dueDate),
    )) {
      const portion = Math.min(remaining, row.balance);
      if (portion > 0) values[row.id] = (portion / 100).toFixed(2);
      remaining -= portion;
    }
    setAllocationValues(values);
  }
  async function save() {
    const allocations: Allocation[] = rows.flatMap((row) => {
      const value = Math.round((Number(allocationValues[row.id]) || 0) * 100);
      return value > 0
        ? [{ loanId: row.loan.id, installmentId: row.id, amount: value }]
        : [];
    });
    const input = {
      customerId,
      amount: paymentAmount,
      date,
      method,
      reference,
      receivedBy: "Demo Cashier",
      remarks,
      allocations,
    };
    const result = await run(
      (draft) =>
        existing
          ? updatePendingPayment(draft, existing.id, input)
          : createPayment(draft, input),
      "Demo payment saved as pending.",
    );
    if (result) router.push(`/payments/record?id=${result.id}`);
  }
  async function post() {
    const result = await run((draft) => {
      postPayment(draft, existing!.id);
      return true;
    }, "Demo payment successfully posted.");
    if (result) setPostOpen(false);
  }
  async function reverse() {
    if (!reason.trim()) {
      setReasonError("A reversal reason is required.");
      return;
    }
    const result = await run((draft) => {
      reversePayment(draft, existing!.id, reason);
      return true;
    }, "Demo payment reversed. Demonstration balances were restored.");
    if (result) setReverseOpen(false);
  }
  return (
    <>
      <AppPageHeader
        eyebrow="Payments / Transaction"
        title="Payment Recording"
        description={
          existing
            ? `${existing.id} · ${readOnly ? "Read-only demonstration transaction" : "Pending demonstration draft"}`
            : "Allocate a fictional payment across one or more installments."
        }
        actions={
          <RouteButton href="/payments" variant="outline" icon="ArrowLeft">
            Back to history
          </RouteButton>
        }
      />
      <DemoBanner>
        No money is collected. Posting and reversal affect demonstration
        balances only.
      </DemoBanner>
      {existing && (
        <div className="transaction-identity">
          <strong>{existing.id}</strong>
          <AppStatusBadge namespace="payment" code={existing.status} />
          {existing.status === "Posted" && (
            <AppButton
              variant="outline"
              size="small"
              leadingIcon="Receipt"
              onClick={() => setReceiptOpen(true)}
            >
              View receipt
            </AppButton>
          )}
        </div>
      )}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void save();
        }}
      >
        <div className="transaction-grid">
          <div className="form-stack">
            <section className="form-section">
              <h2>Customer</h2>
              <p>
                Select an account to see its current demonstration balances.
              </p>
              <AppCombobox
                label="Customer account"
                value={customerId}
                disabled={readOnly || Boolean(existing)}
                onChange={(value) => {
                  setCustomerId(value);
                  setAllocationValues({});
                }}
                options={state.customers.map((c) => ({
                  value: c.id,
                  label: c.name,
                  description: c.id,
                }))}
              />
              {customer && (
                <div className="detail-grid mt-4">
                  <div>
                    <dt>Outstanding balance</dt>
                    <dd>
                      <AppFinancialAmount value={balance} />
                    </dd>
                  </div>
                  <div>
                    <dt>Active loans</dt>
                    <dd>
                      {
                        state.loans.filter(
                          (l) =>
                            l.customerId === customerId &&
                            l.loanStatus === "Active",
                        ).length
                      }
                    </dd>
                  </div>
                </div>
              )}
            </section>
            <section className="form-section">
              <h2>Payment details</h2>
              <p>
                Record fictional references. No payment provider is connected.
              </p>
              <div className="form-grid">
                <AppInput
                  label="Payment date"
                  type="date"
                  required
                  value={date}
                  readOnly={readOnly}
                  onChange={(e) => setDate(e.target.value)}
                />
                <AppInput
                  label="Payment amount (PHP)"
                  type="number"
                  min=".01"
                  step=".01"
                  required
                  value={amount}
                  readOnly={readOnly}
                  onChange={(e) => setAmount(e.target.value)}
                />
                <AppSelect
                  label="Payment method"
                  value={method}
                  disabled={readOnly}
                  onValueChange={(e) => setMethod(e)}
                  options={[
                    "Cash",
                    "GCash",
                    "Maya",
                    "Bank Transfer",
                    "Check",
                  ].map((value) => ({ value, label: value }))}
                />
                <AppInput
                  label="Demonstration reference"
                  value={reference}
                  readOnly={readOnly}
                  onChange={(e) => setReference(e.target.value)}
                />
                <AppInput label="Received by" value="Demo Cashier" readOnly />
                <div className="full-span">
                  <AppTextArea
                    label="Payment remarks"
                    value={remarks}
                    readOnly={readOnly}
                    onChange={(e) => setRemarks(e.target.value)}
                  />
                </div>
              </div>
            </section>
            <AppCard
              title="Loan allocation"
              description="Allocate the full payment to outstanding installments. Partial and advance payments can be previewed."
              action={
                !readOnly && (
                  <AppButton
                    variant="outline"
                    size="small"
                    onClick={autoAllocate}
                    disabled={paymentAmount <= 0 || !customerId}
                  >
                    Allocate oldest due
                  </AppButton>
                )
              }
            >
              {!customerId ? (
                <AppStatePanel
                  title="Select a customer"
                  description="Eligible demonstration installments appear here."
                />
              ) : rows.length === 0 ? (
                <AppStatePanel
                  title="No outstanding installments"
                  description="This account has no eligible demonstration balance."
                />
              ) : (
                <div className="allocation-list">
                  {rows.map((row) => (
                    <div className="allocation-row" key={row.id}>
                      <div>
                        <strong>{row.loan.id}</strong>
                        <p>
                          Installment {row.number} · {shortDate(row.dueDate)}
                        </p>
                      </div>
                      <div>
                        <span className="small muted">Outstanding</span>
                        <AppFinancialAmount value={row.balance} />
                      </div>
                      <AppInput
                        label={`Allocate installment ${row.number} (${row.loan.id}) PHP`}
                        type="number"
                        min="0"
                        step=".01"
                        readOnly={readOnly}
                        value={allocationValues[row.id] ?? ""}
                        onChange={(e) =>
                          setAllocationValues({
                            ...allocationValues,
                            [row.id]: e.target.value,
                          })
                        }
                        placeholder="0.00"
                      />
                      <div>
                        <span className="small muted">Remaining</span>
                        <AppFinancialAmount
                          value={
                            readOnly
                              ? row.balance
                              : Math.max(
                                  0,
                                  row.balance -
                                    Math.round(
                                      (Number(allocationValues[row.id]) || 0) *
                                        100,
                                    ),
                                )
                          }
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </AppCard>
            {existing?.reversalReason && (
              <div className="form-error-summary">
                <h2>Reversal recorded</h2>
                <p>{existing.reversalReason}</p>
                <p>Original values are preserved for demonstration history.</p>
              </div>
            )}
          </div>
          <aside className="transaction-aside">
            <AppCard title="Payment summary">
              <AppFinancialSummary
                rows={[
                  { label: "Payment amount", value: paymentAmount },
                  { label: "Total allocated", value: allocated },
                  {
                    label: "Unallocated amount",
                    value: paymentAmount - allocated,
                  },
                  { label: "Account balance", value: balance, emphasis: true },
                ]}
              />
              <p className="small muted mt-4">
                A pending payment does not change any balance. Posting applies
                the allocation; reversal restores it.
              </p>
            </AppCard>
            <AppCard title="Transaction protection">
              <p className="small muted">
                Posted payments are read-only. Use the confirmed reversal
                workflow to preserve the original demonstration record.
              </p>
            </AppCard>
          </aside>
        </div>
        <div className="form-actions">
          {!readOnly ? (
            <>
              <AppButton variant="outline" type="submit" loading={busy}>
                {existing ? "Update demo draft" : "Save demo payment"}
              </AppButton>
              {existing && (
                <AppButton
                  leadingIcon="CircleCheck"
                  onClick={() => setPostOpen(true)}
                  disabled={busy}
                >
                  Post demo payment
                </AppButton>
              )}
            </>
          ) : (
            <>
              <AppButton
                variant="outline"
                leadingIcon="Receipt"
                onClick={() => setReceiptOpen(true)}
              >
                View receipt
              </AppButton>
              {existing?.status === "Posted" && (
                <AppButton
                  variant="destructive"
                  leadingIcon="Undo2"
                  onClick={() => setReverseOpen(true)}
                >
                  Reverse demo payment
                </AppButton>
              )}
            </>
          )}
        </div>
      </form>
      <AppDialog
        open={postOpen}
        onOpenChange={setPostOpen}
        title="Post demonstration payment?"
        description="Confirm the saved allocation. This changes synthetic balances only and makes the payment read-only."
        footer={
          <>
            <AppButton variant="outline" onClick={() => setPostOpen(false)}>
              Cancel
            </AppButton>
            <AppButton loading={busy} onClick={post}>
              Confirm demo posting
            </AppButton>
          </>
        }
      >
        <AppFinancialSummary
          rows={[
            {
              label: "Payment amount",
              value: existing?.amount ?? 0,
              emphasis: true,
            },
          ]}
        />
      </AppDialog>
      <AppDialog
        open={reverseOpen}
        onOpenChange={setReverseOpen}
        title="Reverse demonstration payment?"
        description="The original record remains visible. Demonstration installment balances will be restored."
        footer={
          <>
            <AppButton variant="outline" onClick={() => setReverseOpen(false)}>
              Keep payment
            </AppButton>
            <AppButton variant="destructive" loading={busy} onClick={reverse}>
              Confirm demo reversal
            </AppButton>
          </>
        }
      >
        <AppTextArea
          label="Reversal reason"
          required
          value={reason}
          onChange={(e) => {
            setReason(e.target.value);
            setReasonError("");
          }}
          error={reasonError}
        />
      </AppDialog>
      {existing && (
        <ReceiptDialog
          payment={existing}
          open={receiptOpen}
          onOpenChange={setReceiptOpen}
        />
      )}
    </>
  );
}

export function ReceiptDialog({
  payment,
  open,
  onOpenChange,
}: {
  payment: Payment;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { state } = useDemo(),
    customer = state.customers.find((c) => c.id === payment.customerId)!;
  const content = `LENDFLOW · DEMONSTRATION RECEIPT\nNot an official payment receipt. No funds moved.\n${payment.id}\n${customer.name}\n${payment.date}\n${payment.method}\n${money(payment.amount)}\nStatus: ${payment.status}\n${payment.allocations.map((a) => `${a.loanId} · ${money(a.amount)}`).join("\n")}`;
  return (
    <AppDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Payment receipt preview"
      description="Synthetic demonstration receipt. Not a valid proof of payment."
      footer={
        <>
          <AppButton variant="outline" onClick={() => onOpenChange(false)}>
            Close
          </AppButton>
          <AppButton
            leadingIcon="Download"
            onClick={() => downloadDemoText(`${payment.id}-DEMO.txt`, content)}
          >
            Download demo receipt
          </AppButton>
        </>
      }
    >
      <div className="receipt">
        <h3>LendFlow</h3>
        <p className="receipt-demo">Demonstration receipt · {payment.status}</p>
        <dl className="detail-grid">
          {[
            ["Reference", payment.id],
            ["Customer", customer.name],
            ["Date", shortDate(payment.date)],
            ["Method", payment.method],
          ].map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
        <AppFinancialSummary
          rows={[{ label: "Amount", value: payment.amount, emphasis: true }]}
        />
        {payment.allocations.map((a) => (
          <div key={a.installmentId} className="detail-row">
            <span>{a.loanId}</span>
            <AppFinancialAmount value={a.amount} />
          </div>
        ))}
        <p className="small muted mt-4">
          No official transaction occurred. This receipt is for UI review only.
        </p>
      </div>
    </AppDialog>
  );
}
