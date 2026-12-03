"use client";
import {
  AppPageHeader,
  AppCard,
  AppKpiCard,
  AppChart,
  AppFinancialAmount,
  AppDataTable,
  AppStatusBadge,
  AppStatePanel,
} from "@lendflow/react-ui";
import {
  metrics,
  scheduleRows,
  collectionSeries,
  loanBalance,
} from "@lendflow/demo-data";
import { useWorkspace } from "./workspace-provider";
import { LiveCustomersPage } from "./customers-page";
import { LiveLoansPage } from "./loans-page";
import { LivePaymentsPage } from "./payments-page";
import { LivePlansPage } from "./plans-page";
import { LiveCatalogPage } from "./catalog-page";
import { CustomerHome, CustomerProducts, ProductOrders } from "./customer-shop";
import { InventoryPage } from "./inventory-page";
import { installmentSettlementStatus } from "../domain/loan-payment-schedule";
import { StaffOnly } from "./common";
import { LiveLink } from "./common";
export function LiveWorkspaceRoute({ route }: { route: string }) {
  return <WorkspaceScreen route={route} />;
}
function WorkspaceScreen({ route }: { route: string }) {
  const { state } = useWorkspace();
  if (!state.isStaff) {
    if (route === "dashboard") return <CustomerHome />;
    if (route === "products") return <CustomerProducts />;
    if (route === "inventory") return <InventoryPage />;
    if (route === "orders") return <ProductOrders />;
    if (!["loans", "loans/details", "payments"].includes(route))
      return <StaffOnly />;
  }
  if (route === "inventory") return <InventoryPage />;
  if (route === "orders") return <ProductOrders />;
  if (route.startsWith("customers")) return <LiveCustomersPage route={route} />;
  if (route.startsWith("loans")) return <LiveLoansPage route={route} />;
  if (route.startsWith("payments")) return <LivePaymentsPage route={route} />;
  if (route === "settings" || route === "settings/loan-plans")
    return <LivePlansPage />;
  if (route.startsWith("settings/"))
    return (
      <AppStatePanel
        title="Access is managed in Supabase"
        description="Create Auth users in Supabase, then have the project owner authorize staff membership. Customers are linked by Auth user UUID on their customer record."
      />
    );
  if (route.startsWith("products"))
    return <LiveCatalogPage key={route} route={route} />;
  return (
    <LiveDashboard
      collections={route.startsWith("collections")}
      reports={route.startsWith("reports")}
    />
  );
}
function LiveDashboard({
  collections = false,
  reports = false,
}: {
  collections?: boolean;
  reports?: boolean;
}) {
  const { state } = useWorkspace(),
    m = metrics(state),
    rows = scheduleRows(state);
  return (
    <>
      <AppPageHeader
        title={
          collections
            ? "Collection Monitoring"
            : reports
              ? "Lending Reports"
              : "Business Overview"
        }
        description={`Live Supabase records · As of ${state.asOf}`}
        actions={
          state.isStaff && (
            <>
              <LiveLink href="/customers/enrollment" variant="outline">
                Enroll customer
              </LiveLink>
              <LiveLink href="/loans/application">Create application</LiveLink>
            </>
          )
        }
      />
      {!state.isStaff && !state.currentCustomerId && (
        <AppCard title="Your account is not linked">
          <p>
            Ask the owner to link your Auth user to a customer record or
            authorize your staff account. No financial data is visible until
            access is configured.
          </p>
        </AppCard>
      )}
      <div className="kpi-grid">
        <AppKpiCard
          title="Outstanding receivables"
          value={<AppFinancialAmount value={m.outstanding} />}
          icon="Wallet"
          description="Released balances"
        />
        <AppKpiCard
          title="Collections this month"
          value={<AppFinancialAmount value={m.collections} />}
          icon="Receipt"
          description="Posted allocations"
        />
        <AppKpiCard
          title="Active customers"
          value={m.activeCustomers}
          icon="Users"
          description="With an outstanding loan"
        />
        <AppKpiCard
          title="Active loans"
          value={m.activeLoans}
          icon="Banknote"
          description="Released, with a balance"
        />
        <AppKpiCard
          title="Pending approvals"
          value={m.pending}
          icon="ClipboardCheck"
          description="Awaiting review"
        />
        <AppKpiCard
          title="Overdue receivables"
          value={<AppFinancialAmount value={m.overdue} />}
          icon="Clock"
          description="Unpaid past-due installments"
          attention
        />
      </div>
      <AppChart
        title="Collections vs expected"
        data={collectionSeries(state)}
      />
      <AppCard title="Daily payment schedule">
        <AppDataTable
          data={rows.map((r) => ({
            ...r,
            name: r.customer.name,
            paymentStatus: installmentSettlementStatus(r.amount, r.paid),
          }))}
          searchLabel="Search due installments"
          filterKey="delinquency"
          filterOptions={["Current", "DueToday", "Overdue"]}
          columns={[
            { key: "name", label: "Customer" },
            { key: "dueDate", label: "Due date" },
            {
              key: "amount",
              label: "Amount",
              numeric: true,
              render: (r) => <AppFinancialAmount value={r.amount} />,
            },
            {
              key: "paid",
              label: "Paid",
              numeric: true,
              render: (r) => <AppFinancialAmount value={r.paid} />,
            },
            {
              key: "paymentStatus",
              label: "Payment status",
              render: (r) => (
                <AppStatusBadge
                  namespace="installment"
                  code={r.paymentStatus}
                />
              ),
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
          ]}
          onView={(r) =>
            window.location.assign(`/loans/details?id=${r.loan.id}`)
          }
        />
      </AppCard>
    </>
  );
}
