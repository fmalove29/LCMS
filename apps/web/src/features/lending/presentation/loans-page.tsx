"use client";
import * as React from "react";
import { useSearchParams } from "next/navigation";
import {
  AppPageHeader,
  AppCard,
  AppSelect,
  AppCurrencyInput,
  AppTextArea,
  AppInput,
  AppButton,
  AppDataTable,
  AppFinancialAmount,
  AppStatusBadge,
  AppFinancialSummary,
  AppApprovalTimeline,
  AppDialog,
  AppStatePanel,
} from "@lendflow/react-ui";
import { totalPayable, loanBalance, money } from "@lendflow/demo-data";
import { useWorkspace } from "./workspace-provider";
import {
  LiveLink,
  useLendingAction,
  ActionError,
  StaffOnly,
  NotFound,
} from "./common";
import { loanPaymentSchedule } from "../domain/loan-payment-schedule";
import installmentStatuses from "../../../../../../packages/design-tokens/tokens/status.json";
import { quoteDailyLoan } from "../domain/loan-preview";
import type { LiveLoan, LendingAction } from "../domain/lending-repository";
export function LiveLoansPage({ route }: { route: string }) {
  const { state } = useWorkspace(),
    id = useSearchParams().get("id"),
    loan = state.loans.find((l) => l.id === id);
  if (id) {
    if (!loan) return <NotFound />;
    return <LoanDetails key={loan.id + loan.version} loan={loan} />;
  }
  if (route.endsWith("application")) {
    if (!state.isStaff) return <StaffOnly />;
    return <LoanEditor />;
  }
  const filter = route.split("/")[1],
    rows = state.loans
      .filter((l) =>
        filter === "review" || filter === "approval"
          ? l.approvalStatus === "ForReview"
          : filter === "approved" || filter === "release"
            ? l.approvalStatus === "Approved" && !l.loanStatus
            : filter === "active"
              ? l.loanStatus === "Active"
              : filter === "completed"
                ? l.loanStatus === "Completed"
                : true,
      )
      .map((l) => ({
        ...l,
        customer:
          state.customers.find((c) => c.id === l.customerId)?.name ?? "",
      }));
  return (
    <>
      <AppPageHeader
        title={
          !state.isStaff
            ? "My Loans"
            : filter === "release"
              ? "Loan Release"
              : filter === "review"
                ? "Applications for Review"
                : "Loans"
        }
        description="Saved applications and daily repayment schedules."
        actions={
          state.isStaff && (
            <LiveLink href="/loans/application">Create application</LiveLink>
          )
        }
      />
      <AppCard>
        <AppDataTable
          data={rows}
          searchLabel="Search loans"
          columns={[
            { key: "id", label: "Reference" },
            { key: "customer", label: "Customer" },
            { key: "planName", label: "Plan" },
            {
              key: "principal",
              label: "Principal",
              numeric: true,
              render: (l) => <AppFinancialAmount value={l.principal} />,
            },
            {
              key: "approvalStatus",
              label: "Approval",
              render: (l) => (
                <AppStatusBadge namespace="approval" code={l.approvalStatus} />
              ),
            },
            {
              key: "loanStatus",
              label: "Account",
              render: (l) =>
                l.loanStatus ? (
                  <AppStatusBadge namespace="loan" code={l.loanStatus} />
                ) : (
                  "Not released"
                ),
            },
          ]}
          onView={(l) => window.location.assign(`/loans/details?id=${l.id}`)}
        />
      </AppCard>
    </>
  );
}
function LoanEditor({ loan, close }: { loan?: LiveLoan; close?: () => void }) {
  const { state, save, busy, error } = useLendingAction(),
    [customerId, setCustomer] = React.useState(loan?.customerId ?? ""),
    [planId, setPlan] = React.useState(loan?.planId ?? ""),
    [principal, setPrincipal] = React.useState<number | null>(
      loan?.principal ?? null,
    ),
    [type, setType] = React.useState(loan?.type ?? "Cash"),
    [remarks, setRemarks] = React.useState(loan?.remarks ?? "");
  const plan = state.plans.find((p) => p.id === planId);
  let quote: ReturnType<typeof quoteDailyLoan> | null = null;
  try {
    if (plan && principal) quote = quoteDailyLoan(principal, plan);
  } catch {}
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!quote || !customerId || !planId) return;
    await save(
      "loan.save",
      {
        id: loan?.id,
        version: loan?.version,
        customerId,
        planId,
        planVersion: plan?.version,
        principal,
        type,
        remarks,
      },
      "/loans/details",
    );
  }
  return (
    <>
      <AppPageHeader
        title={loan ? "Edit Loan Application" : "Create Loan Application"}
        description="Select an owner-maintained plan. The server saves the agreed interest and daily payment terms."
        actions={
          <LiveLink href="/loans" variant="outline">
            Back to loans
          </LiveLink>
        }
      />
      <ActionError message={error} />
      {state.plans.filter((p) => p.active).length === 0 && (
        <AppCard title="A loan plan is required">
          <p>
            The owner must add an active interest and payment-term plan before
            applications can be saved.
          </p>
          <LiveLink href="/settings/loan-plans" variant="outline">
            Interest & payment terms
          </LiveLink>
        </AppCard>
      )}
      <form onSubmit={submit}>
        <div className="screens-two">
          <AppCard title="Application details">
            <div className="form-grid">
              <AppSelect
                label="Customer"
                placeholder="Choose customer"
                value={customerId}
                onValueChange={(e) => setCustomer(e)}
                disabled={Boolean(loan) || busy}
                options={[
                  ...state.customers
                    .filter(
                      (c) =>
                        c.accountStatus === "Active" || c.id === customerId,
                    )
                    .map((c) => ({ value: c.id, label: c.name })),
                ]}
                required
              />
              <AppSelect
                label="Loan plan"
                placeholder="Choose loan plan"
                value={planId}
                onValueChange={(e) => setPlan(e)}
                options={[
                  ...state.plans
                    .filter((p) => p.active)
                    .map((p) => ({
                      value: p.id,
                      label: `${p.name} · ${p.termDays} days`,
                    })),
                ]}
                required
              />
              <AppCurrencyInput
                label="Principal amount (PHP)"
                valueMinor={principal}
                onValueChange={setPrincipal}
                minMinor={1}
                maxMinor={1000000000000}
                disabled={busy}
              />
              <AppSelect
                label="Loan type"
                value={type}
                onValueChange={(e) => setType(e as "Cash" | "Item")}
                options={[
                  { value: "Cash", label: "Cash" },
                  { value: "Item", label: "Item" },
                ]}
              />
              <div className="full-span">
                <AppTextArea
                  label="Purpose / item description / remarks"
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  maxLength={2000}
                />
              </div>
            </div>
          </AppCard>
          <AppCard
            title="Daily payment preview"
            description="Preview only. The saved server schedule is authoritative."
          >
            {quote ? (
              <>
                <AppFinancialSummary
                  rows={[
                    { label: "Principal", value: quote.principal },
                    {
                      label: "Interest for the whole term",
                      value: quote.interest,
                    },
                    {
                      label: "Total payable",
                      value: quote.total,
                      emphasis: true,
                    },
                    {
                      label: `Daily payment · first ${quote.days - 1} days`,
                      value: quote.daily,
                    },
                    { label: "Final daily payment", value: quote.final },
                  ]}
                />
                <p className="small muted">
                  {quote.days} calendar days. Interest is not charged again each
                  day. Due dates start the day after release.
                </p>
              </>
            ) : (
              <p>Select a customer, plan and positive principal amount.</p>
            )}
          </AppCard>
        </div>
        <div className="form-actions">
          {close && (
            <AppButton type="button" variant="outline" onClick={close}>
              Cancel editing
            </AppButton>
          )}
          <AppButton
            type="submit"
            loading={busy}
            disabled={!quote || !customerId}
          >
            Save application
          </AppButton>
        </div>
      </form>
    </>
  );
}
function LoanDetails({ loan }: { loan: LiveLoan }) {
  const { state, save, busy, error } = useLendingAction(),
    [editing, setEditing] = React.useState(false),
    [action, setAction] = React.useState<LendingAction | null>(null),
    [decision, setDecision] = React.useState("Approved"),
    [remarks, setRemarks] = React.useState(""),
    [date, setDate] = React.useState(state.asOf),
    [method, setMethod] = React.useState("Cash"),
    [reference, setReference] = React.useState("");
  if (editing)
    return <LoanEditor loan={loan} close={() => setEditing(false)} />;
  const customer = state.customers.find((c) => c.id === loan.customerId);
  async function confirm() {
    if (!action) return;
    if (
      await save(action, {
        id: loan.id,
        version: loan.version,
        decision,
        remarks,
        date,
        method,
        reference,
      })
    )
      setAction(null);
  }
  return (
    <>
      <AppPageHeader
        title="Loan Details"
        description={`${customer?.name ?? ""} · ${loan.id}`}
        actions={
          <LiveLink href="/loans" variant="outline">
            Back to loans
          </LiveLink>
        }
      />
      <div className="specimen-wrap">
        <AppStatusBadge namespace="approval" code={loan.approvalStatus} />
        {loan.loanStatus && (
          <AppStatusBadge namespace="loan" code={loan.loanStatus} />
        )}
      </div>
      <ActionError message={error} />
      <div className="screens-two">
        <AppCard
          title={loan.planName}
          description={`${loan.termDays} daily calendar-day installments · terms fixed when the application was saved`}
        >
          <AppFinancialSummary
            rows={[
              { label: "Principal", value: loan.principal },
              { label: "Whole-term interest", value: loan.interest },
              {
                label: "Total payable",
                value: totalPayable(loan),
                emphasis: true,
              },
              ...(loan.loanStatus
                ? [{ label: "Outstanding", value: loanBalance(state, loan) }]
                : []),
            ]}
          />
          <p className="mt-4">{loan.remarks}</p>
        </AppCard>
        <AppCard title="History">
          <AppApprovalTimeline events={loan.history} />
        </AppCard>
      </div>
      <AppCard
        title="Daily Payment Schedule"
        description={
          loan.releaseDate
            ? `Based on release date ${loan.releaseDate}.`
            : `Provisional dates until release.`
        }
      >
        <AppDataTable
          data={loanPaymentSchedule(loan, state.payments, state.asOf).map(
            (row) => ({
              ...row,
              paymentLabel:
                installmentStatuses.installment[row.paymentStatus].label,
            }),
          )}
          filterKey="paymentLabel"
          filterOptions={Object.values(installmentStatuses.installment).map(
            (status) => status.label,
          )}
          columns={[
            { key: "number", label: "Day", numeric: true },
            { key: "dueDate", label: "Due date" },
            {
              key: "amount",
              label: "Amount",
              numeric: true,
              render: (s) => <AppFinancialAmount value={s.amount} />,
            },
            {
              key: "paid",
              label: "Paid",
              numeric: true,
              render: (s) => <AppFinancialAmount value={s.paid} />,
            },
            {
              key: "balance",
              label: "Remaining",
              numeric: true,
              render: (s) => <AppFinancialAmount value={s.balance} />,
            },
            {
              key: "paymentLabel",
              label: "Payment status",
              render: (s) => (
                <AppStatusBadge
                  namespace="installment"
                  code={s.paymentStatus}
                />
              ),
            },
            {
              key: "delinquency",
              label: "Due status",
              render: (s) =>
                s.delinquency ? (
                  <AppStatusBadge
                    namespace="delinquency"
                    code={s.delinquency}
                  />
                ) : (
                  "—"
                ),
            },
          ]}
          searchLabel="Search daily installments"
        />
        <p className="small muted mt-4">
          Paid amounts reflect posted payments allocated to each installment.
          Pending payments do not reduce balances; reversals restore them.
        </p>
      </AppCard>
      {state.isStaff && (
        <div className="form-actions">
          {loan.approvalStatus === "Open" && (
            <>
              <AppButton variant="outline" onClick={() => setEditing(true)}>
                Edit draft
              </AppButton>
              <AppButton onClick={() => setAction("loan.submit")}>
                Submit for review
              </AppButton>
            </>
          )}
          {loan.approvalStatus === "ForReview" && (
            <>
              <AppButton
                variant="outline"
                onClick={() => {
                  setDecision("Open");
                  setAction("loan.decide");
                }}
              >
                Return to open
              </AppButton>
              <AppButton
                variant="destructive"
                onClick={() => {
                  setDecision("Rejected");
                  setAction("loan.decide");
                }}
              >
                Reject
              </AppButton>
              <AppButton
                onClick={() => {
                  setDecision("Approved");
                  setAction("loan.decide");
                }}
              >
                Approve
              </AppButton>
            </>
          )}
          {loan.approvalStatus === "Approved" && !loan.loanStatus && (
            <AppButton onClick={() => setAction("loan.release")}>
              Release loan
            </AppButton>
          )}
          {loan.loanStatus === "Active" && (
            <LiveLink href={`/payments/record?customer=${loan.customerId}`}>
              Record payment
            </LiveLink>
          )}
        </div>
      )}
      <AppDialog
        open={Boolean(action)}
        onOpenChange={(open) => {
          if (!open) setAction(null);
        }}
        title={
          action === "loan.release"
            ? "Confirm loan release"
            : action === "loan.submit"
              ? "Submit for review?"
              : `Confirm ${decision.toLowerCase()} decision`
        }
        description="This changes a saved record in the live workspace."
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
              loading={busy}
              onClick={confirm}
              disabled={
                (action === "loan.release" && !reference.trim()) ||
                (action === "loan.decide" &&
                  decision !== "Approved" &&
                  !remarks.trim())
              }
            >
              Confirm
            </AppButton>
          </>
        }
      >
        <ActionError message={error} />
        {action === "loan.release" && (
          <>
            <AppFinancialAmount value={loan.principal} large />
            <AppInput
              label="Release date"
              type="date"
              max={state.asOf}
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
            <AppSelect
              label="Release method"
              value={method}
              onValueChange={(e) => setMethod(e)}
              options={["Cash", "Bank Transfer", "Other"].map((value) => ({
                value,
                label: value,
              }))}
            />
            <AppInput
              label="Release reference"
              required
              value={reference}
              onChange={(e) => setReference(e.target.value)}
              maxLength={100}
            />
          </>
        )}
        <AppTextArea
          label="Decision / release remarks"
          value={remarks}
          onChange={(e) => setRemarks(e.target.value)}
          maxLength={2000}
        />
      </AppDialog>
    </>
  );
}
