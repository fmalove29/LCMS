"use client";
import * as React from "react";
import {
  AppPageHeader,
  AppCard,
  AppInput,
  AppSelect,
  AppCurrencyInput,
  AppButton,
  AppDataTable,
  AppSwitch,
  AppStatePanel,
} from "@lendflow/react-ui";
import { useWorkspace } from "./workspace-provider";
import { useLendingAction, ActionError, StaffOnly } from "./common";
import type { LoanPlan } from "../domain/lending-repository";
export function LivePlansPage() {
  const { state } = useWorkspace(),
    [editing, setEditing] = React.useState<LoanPlan | null | undefined>(
      undefined,
    );
  if (!state.isStaff) return <StaffOnly />;
  return (
    <>
      <AppPageHeader
        title="Interest & Payment Terms"
        description="Owner-maintained whole-term interest and daily calendar-day repayment plans."
        actions={
          state.isOwner && (
            <AppButton onClick={() => setEditing(null)}>
              Add loan plan
            </AppButton>
          )
        }
      />
      <AppCard
        title="Loan plans"
        description="Plan changes apply to future applications. Existing loans retain their saved interest, duration and schedule."
      >
        <AppDataTable
          data={state.plans}
          searchLabel="Search loan plans"
          columns={[
            { key: "name", label: "Plan" },
            {
              key: "interestKind",
              label: "Interest basis",
              render: (p) =>
                p.interestKind === "flat_percent"
                  ? `${p.interestValue}% for the whole term`
                  : `₱${(p.interestValue / 100).toFixed(2)} for the whole term`,
            },
            { key: "termDays", label: "Days", numeric: true },
            { key: "installments", label: "Daily payments", numeric: true },
            {
              key: "active",
              label: "Active",
              render: (p) => (p.active ? "Active" : "Inactive"),
            },
          ]}
          onView={state.isOwner ? (p) => setEditing(p) : undefined}
        />
      </AppCard>
      {!state.isOwner && <p>Only the owner can add or change plans.</p>}
      {editing !== undefined && (
        <PlanEditor
          key={editing?.id ?? "new"}
          plan={editing ?? undefined}
          close={() => setEditing(undefined)}
        />
      )}
    </>
  );
}
function PlanEditor({ plan, close }: { plan?: LoanPlan; close: () => void }) {
  const { save, busy, error } = useLendingAction(),
    [name, setName] = React.useState(plan?.name ?? ""),
    [kind, setKind] = React.useState(plan?.interestKind ?? "flat_percent"),
    [rate, setRate] = React.useState(String(plan?.interestValue ?? "")),
    [fixed, setFixed] = React.useState<number | null>(
      plan?.interestKind === "fixed_amount" ? plan.interestValue : 0,
    ),
    [days, setDays] = React.useState(String(plan?.termDays ?? 45)),
    [active, setActive] = React.useState(plan?.active ?? true);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const value = kind === "fixed_amount" ? fixed : Number(rate);
    if (value === null || !Number.isFinite(value)) return;
    if (
      await save("plan.save", {
        id: plan?.id,
        version: plan?.version,
        name,
        interestKind: kind,
        interestValue: value,
        termDays: Number(days),
        active,
      })
    )
      close();
  }
  return (
    <form onSubmit={submit}>
      <AppCard
        title={plan ? "Edit loan plan" : "New loan plan"}
        description="The daily installment is (principal + whole-term interest) divided by the number of calendar days. Any centavo remainder goes to the last payment."
      >
        <ActionError message={error} />
        <div className="form-grid">
          <AppInput
            label="Plan name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            maxLength={100}
          />
          <AppInput
            label="Payment term (calendar days)"
            type="number"
            min={1}
            max={3650}
            step={1}
            required
            value={days}
            onChange={(e) => setDays(e.target.value)}
          />
          <AppSelect
            label="Whole-term interest basis"
            value={kind}
            onValueChange={(e) => setKind(e as LoanPlan["interestKind"])}
            options={[
              {
                value: "flat_percent",
                label: "Percentage of principal for the whole term",
              },
              {
                value: "fixed_amount",
                label: "Fixed PHP amount for the whole term",
              },
            ]}
          />
          {kind === "flat_percent" ? (
            <AppInput
              label="Interest rate (%) for the whole term"
              type="number"
              min={0}
              max={1000}
              step="0.0001"
              required
              value={rate}
              onChange={(e) => setRate(e.target.value)}
            />
          ) : (
            <AppCurrencyInput
              label="Whole-term interest amount (PHP)"
              valueMinor={fixed}
              onValueChange={setFixed}
              maxMinor={1000000000}
            />
          )}
          <label className="control-label">
            <AppSwitch
              checked={active}
              onCheckedChange={setActive}
              aria-label="Plan active"
            />
            Active for new applications
          </label>
        </div>
        <div className="form-actions">
          <AppButton type="button" variant="outline" onClick={close}>
            Cancel
          </AppButton>
          <AppButton type="submit" loading={busy}>
            Save loan plan
          </AppButton>
        </div>
      </AppCard>
    </form>
  );
}
