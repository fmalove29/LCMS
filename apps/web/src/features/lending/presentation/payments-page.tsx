"use client";
import * as React from "react";
import { useSearchParams } from "next/navigation";
import {
  AppPageHeader,
  AppCard,
  AppSelect,
  AppCurrencyInput,
  AppInput,
  AppTextArea,
  AppButton,
  AppDataTable,
  AppFinancialAmount,
  AppFinancialSummary,
  AppStatusBadge,
  AppDialog,
} from "@lendflow/react-ui";
import { scheduleRows, money } from "@lendflow/demo-data";
import { useWorkspace } from "./workspace-provider";
import {
  LiveLink,
  useLendingAction,
  ActionError,
  StaffOnly,
  NotFound,
} from "./common";
import type { LivePayment } from "../domain/lending-repository";
export function LivePaymentsPage({ route }: { route: string }) {
  const { state } = useWorkspace(),
    query = useSearchParams(),
    id = query.get("id"),
    payment = state.payments.find((p) => p.id === id);
  if (id) {
    if (!payment) return <NotFound />;
    return (
      <PaymentDetails key={payment.id + payment.version} payment={payment} />
    );
  }
  if (route.endsWith("record")) {
    if (!state.isStaff) return <StaffOnly />;
    return <PaymentEditor initialCustomer={query.get("customer") ?? ""} />;
  }
  const rows = state.payments.map((p) => ({
    ...p,
    customer: state.customers.find((c) => c.id === p.customerId)?.name ?? "",
  }));
  return (
    <>
      <AppPageHeader
        title="Payments"
        description="Saved payment records and allocation history."
        actions={
          state.isStaff && (
            <LiveLink href="/payments/record">Record payment</LiveLink>
          )
        }
      />
      <AppCard>
        <AppDataTable
          data={rows}
          searchLabel="Search payments"
          columns={[
            { key: "reference", label: "Reference" },
            { key: "customer", label: "Customer" },
            { key: "date", label: "Date" },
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
          onView={(p) => window.location.assign(`/payments/record?id=${p.id}`)}
        />
      </AppCard>
    </>
  );
}
function PaymentEditor({
  payment,
  initialCustomer = "",
  close,
}: {
  payment?: LivePayment;
  initialCustomer?: string;
  close?: () => void;
}) {
  const { state, save, busy, error } = useLendingAction(),
    [customerId, setCustomer] = React.useState(
      payment?.customerId ?? initialCustomer,
    ),
    [amount, setAmount] = React.useState<number | null>(
      payment?.amount ?? null,
    ),
    [date, setDate] = React.useState(payment?.date ?? state.asOf),
    [method, setMethod] = React.useState(payment?.method ?? "Cash"),
    [reference, setReference] = React.useState(payment?.reference ?? ""),
    [remarks, setRemarks] = React.useState(payment?.remarks ?? "");
  const rows = scheduleRows(state)
    .filter(
      (r) =>
        r.customer.id === customerId &&
        r.loan.loanStatus === "Active" &&
        r.balance > 0,
    )
    .sort(
      (a, b) => a.dueDate.localeCompare(b.dueDate) || a.id.localeCompare(b.id),
    );
  let remaining = amount ?? 0;
  const allocations = rows.flatMap((row) => {
    const value = Math.min(remaining, row.balance);
    remaining -= value;
    return value > 0
      ? [
          {
            id: row.id,
            loanId: row.loan.id,
            installmentId: row.id,
            dueDate: row.dueDate,
            amount: value,
          },
        ]
      : [];
  });
  const valid = Boolean(
    amount &&
    customerId &&
    reference.trim() &&
    remaining === 0 &&
    allocations.length,
  );
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!valid) return;
    await save(
      "payment.save",
      {
        id: payment?.id,
        version: payment?.version,
        customerId,
        amount,
        date,
        method,
        reference,
        remarks,
        allocations: allocations.map(({ loanId, installmentId, amount }) => ({
          loanId,
          installmentId,
          amount,
        })),
      },
      "/payments/record",
    );
  }
  return (
    <>
      <AppPageHeader
        title={payment ? "Edit Pending Payment" : "Payment Recording"}
        description="Save a pending payment, review its allocation, then post it to apply balances."
        actions={
          <LiveLink href="/payments" variant="outline">
            Payment history
          </LiveLink>
        }
      />
      <ActionError message={error} />
      <form onSubmit={submit}>
        <div className="screens-two">
          <AppCard title="Payment details">
            <div className="form-grid">
              <AppSelect
                label="Customer account"
                placeholder="Choose customer"
                value={customerId}
                disabled={Boolean(payment) || busy}
                onValueChange={(e) => setCustomer(e)}
                options={[
                  ...state.customers.map((c) => ({
                    value: c.id,
                    label: c.name,
                  })),
                ]}
                required
              />
              <AppCurrencyInput
                label="Payment amount (PHP)"
                valueMinor={amount}
                onValueChange={setAmount}
                minMinor={1}
                maxMinor={2000000000000}
                disabled={busy}
              />
              <AppInput
                label="Payment date"
                type="date"
                value={date}
                max={state.asOf}
                onChange={(e) => setDate(e.target.value)}
                required
              />
              <AppSelect
                label="Payment method"
                value={method}
                onValueChange={(e) => setMethod(e)}
                options={[
                  "Cash",
                  "Bank Transfer",
                  "GCash",
                  "Maya",
                  "Other",
                ].map((value) => ({ value, label: value }))}
              />
              <div className="full-span">
                <AppInput
                  label="Payment reference"
                  required
                  maxLength={100}
                  value={reference}
                  onChange={(e) => setReference(e.target.value)}
                  description="A unique receipt or external transaction reference."
                />
              </div>
              <div className="full-span">
                <AppTextArea
                  label="Remarks"
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  maxLength={2000}
                />
              </div>
            </div>
          </AppCard>
          <AppCard
            title="Allocation preview"
            description="Applied to oldest outstanding daily installments first. The server rechecks every balance before posting."
          >
            <AppFinancialSummary
              rows={[
                { label: "Payment", value: amount ?? 0 },
                { label: "Allocated", value: (amount ?? 0) - remaining },
                { label: "Unallocated", value: remaining, emphasis: true },
              ]}
            />
            {remaining > 0 && (
              <p role="alert">
                The payment exceeds the available outstanding balance.
              </p>
            )}
            <AppDataTable
              data={allocations}
              searchLabel="Search allocations"
              columns={[
                { key: "dueDate", label: "Due date" },
                { key: "loanId", label: "Loan" },
                {
                  key: "amount",
                  label: "Allocated",
                  numeric: true,
                  render: (r) => <AppFinancialAmount value={r.amount} />,
                },
              ]}
            />
          </AppCard>
        </div>
        <div className="form-actions">
          {close && (
            <AppButton type="button" variant="outline" onClick={close}>
              Cancel editing
            </AppButton>
          )}
          <AppButton type="submit" loading={busy} disabled={!valid}>
            Save pending payment
          </AppButton>
        </div>
      </form>
    </>
  );
}
function PaymentDetails({ payment }: { payment: LivePayment }) {
  const { state, save, busy, error } = useLendingAction(),
    [editing, setEditing] = React.useState(false),
    [action, setAction] = React.useState<"post" | "reverse" | null>(null),
    [reason, setReason] = React.useState("");
  if (editing)
    return <PaymentEditor payment={payment} close={() => setEditing(false)} />;
  const customer = state.customers.find((c) => c.id === payment.customerId);
  async function confirm() {
    if (!action) return;
    if (
      await save(action === "post" ? "payment.post" : "payment.reverse", {
        id: payment.id,
        version: payment.version,
        reason,
      })
    )
      setAction(null);
  }
  return (
    <>
      <AppPageHeader
        title="Payment Details"
        description={`${payment.reference} · ${customer?.name ?? ""}`}
        actions={
          <LiveLink href="/payments" variant="outline">
            Payment history
          </LiveLink>
        }
      />
      <ActionError message={error} />
      <div className="screens-two">
        <AppCard title="Payment record">
          <AppStatusBadge namespace="payment" code={payment.status} />
          <p className="mt-4">
            <AppFinancialAmount value={payment.amount} large />
          </p>
          <dl className="detail-grid mt-4">
            <div>
              <dt>Date</dt>
              <dd>{payment.date}</dd>
            </div>
            <div>
              <dt>Method</dt>
              <dd>{payment.method}</dd>
            </div>
            <div>
              <dt>Reference</dt>
              <dd>{payment.reference}</dd>
            </div>
          </dl>
          <p>{payment.remarks}</p>
          {payment.reversalReason && (
            <p>Reversal reason: {payment.reversalReason}</p>
          )}
        </AppCard>
        <AppCard title="Allocations">
          <AppDataTable
            data={payment.allocations.map((a) => ({
              ...a,
              id: a.installmentId,
            }))}
            searchLabel="Search payment allocations"
            columns={[
              { key: "loanId", label: "Loan" },
              { key: "installmentId", label: "Installment" },
              {
                key: "amount",
                label: "Amount",
                numeric: true,
                render: (a) => <AppFinancialAmount value={a.amount} />,
              },
            ]}
          />
        </AppCard>
      </div>
      <div className="form-actions">
        {state.isStaff && payment.status === "Pending" && (
          <>
            <AppButton variant="outline" onClick={() => setEditing(true)}>
              Edit pending payment
            </AppButton>
            <AppButton onClick={() => setAction("post")}>
              Post payment
            </AppButton>
          </>
        )}
        {state.isStaff && payment.status === "Posted" && (
          <AppButton variant="destructive" onClick={() => setAction("reverse")}>
            Reverse payment
          </AppButton>
        )}
        <AppButton variant="outline" onClick={() => window.print()}>
          Print payment record
        </AppButton>
      </div>
      <AppDialog
        open={Boolean(action)}
        onOpenChange={(open) => {
          if (!open) setAction(null);
        }}
        title={
          action === "post" ? "Post this payment?" : "Reverse this payment?"
        }
        description={
          action === "post"
            ? "Posting applies the saved allocation to outstanding balances."
            : "Reversal restores the posted allocation and retains the audit history."
        }
        footer={
          <>
            <AppButton
              variant="outline"
              onClick={() => setAction(null)}
              disabled={busy}
            >
              Cancel
            </AppButton>
            <AppButton
              variant={action === "reverse" ? "destructive" : "primary"}
              loading={busy}
              onClick={confirm}
              disabled={action === "reverse" && !reason.trim()}
            >
              Confirm {action}
            </AppButton>
          </>
        }
      >
        <p>
          {customer?.name} · {payment.reference}
        </p>
        <AppFinancialAmount value={payment.amount} large />
        <ActionError message={error} />
        {action === "reverse" && (
          <AppTextArea
            label="Reversal reason"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            required
            maxLength={2000}
          />
        )}
      </AppDialog>
    </>
  );
}
