"use client";
import * as React from "react";
import Link from "../layout/route-link";
import {
  AppPageHeader,
  AppButton,
  AppInput,
  AppSelect,
  AppCard,
  AppFinancialAmount,
  AppKpiCard,
  AppIcons,
  AppDataTable,
  AppStatusBadge,
  AppChart,
  type AppColumn,
  type AppIconName,
} from "@lendflow/react-ui";
import {
  metrics,
  collectionSeries,
  scheduleRows,
  totalPayable,
  shortDate,
  type DemoState,
} from "@lendflow/demo-data";
import { useDemo } from "../demo/provider";
import { agingSeries, extraAnalytics } from "./operations";
import { RouteButton, PersonCell } from "./common";
export function DashboardPage() {
  const { state } = useDemo(),
    [period, setPeriod] = React.useState("This month"),
    [type, setType] = React.useState("All"),
    [from, setFrom] = React.useState("2026-11-01"),
    [to, setTo] = React.useState(state.asOf),
    [table, setTable] = React.useState("Pending applications");
  const filtered: DemoState = {
    ...state,
    loans: state.loans.filter((l) => type === "All" || l.type === type),
    payments: state.payments.map((p) => ({
      ...p,
      allocations: p.allocations.filter(
        (a) =>
          type === "All" ||
          state.loans.find((l) => l.id === a.loanId)?.type === type,
      ),
    })),
  };
  const analytics = extraAnalytics(filtered);
  const m = metrics(filtered),
    rows = scheduleRows(filtered),
    inRange = (date: string) => date >= from && date <= to;
  const collections = filtered.payments
    .filter((p) => p.status === "Posted" && inRange(p.date))
    .reduce(
      (sum, p) => sum + p.allocations.reduce((s, a) => s + a.amount, 0),
      0,
    );
  const expected = rows
      .filter((s) => inRange(s.dueDate))
      .reduce((sum, s) => sum + s.amount, 0),
    performance = expected
      ? Math.min(100, Math.round((collections / expected) * 100))
      : 0;
  function choosePeriod(value: string) {
    setPeriod(value);
    if (value === "Today") {
      setFrom(state.asOf);
      setTo(state.asOf);
    } else if (value === "This week") {
      setFrom("2026-11-23");
      setTo("2026-11-29");
    } else if (value === "This month") {
      setFrom("2026-11-01");
      setTo(state.asOf);
    } else if (value === "This year") {
      setFrom("2026-01-01");
      setTo(state.asOf);
    }
  }
  const pending = filtered.loans
    .filter((l) => l.approvalStatus === "ForReview")
    .map((l) => ({
      ...l,
      name: state.customers.find((c) => c.id === l.customerId)!.name,
      total: totalPayable(l),
    }));
  const loanColumns: AppColumn<(typeof pending)[number]>[] = [
    {
      key: "id",
      label: "Application",
      render: (r) => (
        <Link className="record-link" href={`/loans/approval?id=${r.id}`}>
          {r.id}
        </Link>
      ),
    },
    {
      key: "name",
      label: "Customer",
      render: (r) => <PersonCell name={r.name} id={r.customerId} />,
    },
    { key: "type", label: "Type" },
    {
      key: "principal",
      label: "Principal",
      numeric: true,
      render: (r) => <AppFinancialAmount value={r.principal} />,
    },
    {
      key: "approvalStatus",
      label: "Status",
      render: (r) => (
        <AppStatusBadge namespace="approval" code={r.approvalStatus} />
      ),
    },
  ];
  const due = rows
    .filter((s) =>
      table === "Overdue accounts"
        ? s.dueDate < state.asOf && s.balance > 0
        : s.dueDate === state.asOf && s.balance > 0,
    )
    .map((s) => ({ ...s, name: s.customer.name }));
  const dueColumns: AppColumn<(typeof due)[number]>[] = [
    {
      key: "name",
      label: "Customer",
      render: (r) => <PersonCell name={r.name} id={r.customer.id} />,
    },
    { key: "dueDate", label: "Due date", render: (r) => shortDate(r.dueDate) },
    {
      key: "amount",
      label: "Expected",
      numeric: true,
      render: (r) => <AppFinancialAmount value={r.amount} />,
    },
    {
      key: "balance",
      label: "Remaining",
      numeric: true,
      render: (r) => <AppFinancialAmount value={r.balance} />,
    },
    {
      key: "delinquency",
      label: "Status",
      render: (r) => (
        <AppStatusBadge
          namespace="delinquency"
          code={r.delinquency as "Current" | "DueToday" | "Overdue"}
        />
      ),
    },
  ];
  const recent = filtered.payments
    .filter((p) => p.status === "Posted" && inRange(p.date))
    .map((p) => ({
      ...p,
      name: state.customers.find((c) => c.id === p.customerId)!.name,
    }));
  return (
    <>
      <AppPageHeader
        eyebrow="Workspace / Dashboard"
        title="Business Overview"
        description="Monitor loans, collections, receivables, and customer activity."
        actions={
          <>
            <span className="small muted">As of 24 Nov 2026</span>
            <RouteButton href="/loans/application" icon="Plus">
              Create application
            </RouteButton>
          </>
        }
      />
      <div className="dashboard-filters">
        <div className="period-options">
          {["Today", "This week", "This month", "This year", "Custom"].map(
            (value) => (
              <button
                key={value}
                aria-pressed={period === value}
                onClick={() => choosePeriod(value)}
              >
                {value}
              </button>
            ),
          )}
        </div>
        <div className="dashboard-filter-fields">
          {period === "Custom" && (
            <>
              <AppInput
                label="From date"
                type="date"
                value={from}
                onChange={(e) => setFrom(e.target.value)}
              />
              <AppInput
                label="To date"
                type="date"
                min={from}
                value={to}
                onChange={(e) => setTo(e.target.value)}
              />
            </>
          )}
          <AppSelect
            label="Loan type"
            value={type}
            onValueChange={(e) => setType(e)}
            options={["All", "Cash", "Item"].map((value) => ({
              value,
              label: value === "All" ? "All loan types" : `${value} loans`,
            }))}
          />
        </div>
      </div>
      <div className="kpi-grid">
        {[
          {
            title: "Outstanding receivables",
            value: <AppFinancialAmount value={m.outstanding} />,
            icon: "Wallet",
            description: "Current demonstration balance",
          },
          {
            title: "Collections in period",
            value: <AppFinancialAmount value={collections} />,
            icon: "Receipt",
            description: `${shortDate(from)} – ${shortDate(to)}`,
          },
          {
            title: "Active customers",
            value: m.activeCustomers,
            icon: "Users",
            description: "With an outstanding loan",
          },
          {
            title: "Active loans",
            value: m.activeLoans,
            icon: "Banknote",
            description: "Released, with a balance",
          },
          {
            title: "Pending approvals",
            value: m.pending,
            icon: "ClipboardCheck",
            description: "Awaiting administrator review",
          },
          {
            title: "Overdue receivables",
            value: <AppFinancialAmount value={m.overdue} />,
            icon: "ClockAlert",
            description: "Scheduled before 24 Nov 2026",
          },
        ].map((kpi) => (
          <AppKpiCard
            key={kpi.title}
            {...kpi}
            icon={kpi.icon as AppIconName}
            attention={kpi.title === "Overdue receivables"}
          />
        ))}
      </div>
      <div className="dashboard-grid">
        <AppChart
          title="Collections vs expected"
          description="Scheduled amounts and posted demonstration allocations · PHP"
          data={collectionSeries(filtered)}
        />
        <div className="collection-focus">
          <p className="eyebrow">Collection focus</p>
          <h2>Make every collection count.</h2>
          <AppFinancialAmount value={collections} large />
          <div className="collection-progress">
            <span style={{ width: `${performance}%` }} />
          </div>
          <p className="collection-caption">
            {performance}% of scheduled collections in this period
          </p>
          <dl>
            <div>
              <dt>Expected in period</dt>
              <dd>
                <AppFinancialAmount value={expected} />
              </dd>
            </div>
            <div>
              <dt>Still to collect</dt>
              <dd>
                <AppFinancialAmount
                  value={Math.max(0, expected - collections)}
                />
              </dd>
            </div>
          </dl>
          <RouteButton
            href="/collections"
            variant="outline"
            icon="ArrowUpRight"
          >
            View collections
          </RouteButton>
        </div>
      </div>
      <div className="dashboard-grid">
        <AppCard
          title="Your next actions"
          description="A clear path through today's demonstration workload."
        >
          <div className="action-queue">
            {[
              {
                title: `${m.pending} applications need review`,
                text: "Review credit information and supporting details.",
                url: "/loans/review",
                icon: "ClipboardCheck",
              },
              {
                title: `${rows.filter((s) => s.dueDate === state.asOf && s.balance > 0).length} installments due today`,
                text: "Monitor scheduled collections and follow-ups.",
                url: "/collections",
                icon: "CalendarDays",
              },
              {
                title: "Record a demonstration payment",
                text: "Allocate, confirm, then preview the receipt.",
                url: "/payments/record",
                icon: "Wallet",
              },
            ].map((action) => {
              const Icon = AppIcons[action.icon as AppIconName];
              return (
                <Link key={action.url} href={action.url}>
                  <span className="queue-icon">
                    <Icon />
                  </span>
                  <div>
                    <strong>{action.title}</strong>
                    <p>{action.text}</p>
                  </div>
                  <AppIcons.ChevronRight />
                </Link>
              );
            })}
          </div>
        </AppCard>
        <AppChart
          title="Loan type distribution"
          description="Released principal by type · PHP"
          kind="donut"
          data={["Cash", "Item"].map((kind) => ({
            month: `${kind} loans`,
            expected: 0,
            collected:
              filtered.loans
                .filter((l) => l.loanStatus && l.type === kind)
                .reduce((s, l) => s + l.principal, 0) / 100,
          }))}
        />
      </div>
      <details className="dashboard-analytics">
        <summary>Explore more analytics</summary>
        <div className="screens-two mt-4">
          <AppChart
            title="Loan release trend"
            description="Application and released principal · PHP"
            kind="line"
            data={analytics.releases}
            expectedLabel="Reference"
            collectedLabel="Released principal"
          />
          <AppChart
            title="Receivable aging"
            description="Outstanding installments by days past due · PHP"
            kind="bar"
            data={agingSeries(filtered)}
            expectedLabel="Reference"
            collectedLabel="Outstanding"
          />
          <AppChart
            title="Collection performance"
            description="Posted allocations against scheduled installments · PHP"
            kind="bar"
            data={collectionSeries(filtered)}
          />
          <AppChart
            title="Sales by brand · demonstration"
            description="Released item principal by product brand; not revenue · PHP"
            kind="bar"
            data={analytics.brands}
            expectedLabel="Reference"
            collectedLabel="Item principal"
          />
        </div>
      </details>
      <AppCard
        title="Operational overview"
        description="Explore the records behind the numbers."
        action={
          <RouteButton
            href="/customers/enrollment"
            variant="outline"
            size="small"
            icon="Plus"
          >
            Enroll customer
          </RouteButton>
        }
      >
        <div
          className="inline-tabs"
          role="tablist"
          aria-label="Operational records"
        >
          {[
            "Pending applications",
            "Due today",
            "Recent payments",
            "Overdue accounts",
          ].map((value) => (
            <button
              role="tab"
              aria-selected={table === value}
              key={value}
              onClick={() => setTable(value)}
            >
              {value}
            </button>
          ))}
        </div>
        {table === "Pending applications" ? (
          <AppDataTable
            data={pending}
            columns={loanColumns}
            searchLabel="Search applications"
          />
        ) : table === "Recent payments" ? (
          <AppDataTable
            data={recent}
            columns={[
              { key: "id", label: "Payment reference" },
              { key: "name", label: "Customer" },
              { key: "date", label: "Date" },
              {
                key: "amount",
                label: "Amount",
                numeric: true,
                render: (r) => <AppFinancialAmount value={r.amount} />,
              },
              {
                key: "status",
                label: "Status",
                render: (r) => (
                  <AppStatusBadge namespace="payment" code={r.status} />
                ),
              },
            ]}
            searchLabel="Search payments"
          />
        ) : (
          <AppDataTable
            data={due}
            columns={dueColumns}
            searchLabel="Search due installments"
          />
        )}
      </AppCard>
    </>
  );
}
