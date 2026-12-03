"use client";
import * as React from "react";
import { useSearchParams } from "next/navigation";
import {
  AppPageHeader,
  AppButton,
  AppIconButton,
  AppCard,
  AppDataTable,
  AppInput,
  AppSelect,
  AppTextArea,
  AppCombobox,
  AppFinancialAmount,
  AppFinancialSummary,
  AppKpiCard,
  AppProductCard,
  AppStatusBadge,
  AppDialog,
  AppChart,
  AppIcons,
  type AppIconName,
  type AppColumn,
} from "@lendflow/react-ui";
import {
  scheduleRows,
  metrics,
  collectionSeries,
  totalPayable,
  loanBalance,
  shortDate,
  type DemoState,
  type Product,
} from "@lendflow/demo-data";
import { useDemo } from "../demo/provider";
import {
  DemoBanner,
  RouteButton,
  PersonCell,
  useDemoAction,
  downloadDemoText,
} from "./common";

export function CollectionsPage({
  initialTab = "Due today",
}: {
  initialTab?: string;
}) {
  const { state } = useDemo(),
    { run, busy } = useDemoAction(),
    [tab, setTab] = React.useState(initialTab),
    [followId, setFollowId] = React.useState(""),
    [date, setDate] = React.useState(state.asOf),
    [method, setMethod] = React.useState("Phone call"),
    [remarks, setRemarks] = React.useState(""),
    [promiseDate, setPromiseDate] = React.useState("2026-11-30"),
    [promiseAmount, setPromiseAmount] = React.useState(""),
    m = metrics(state),
    rows = scheduleRows(state);
  const data = rows
    .filter((s) =>
      tab === "Due today"
        ? s.dueDate === state.asOf && s.balance > 0
        : tab === "Upcoming"
          ? s.dueDate > state.asOf && s.balance > 0
          : tab === "Overdue"
            ? s.dueDate < state.asOf && s.balance > 0
            : tab === "Partially paid"
              ? s.paid > 0 && s.balance > 0
              : s.balance === 0,
    )
    .map((s) => ({
      ...s,
      name: s.customer.name,
      mobile: s.customer.mobile,
      loanId: s.loan.id,
      daysOverdue: Math.max(
        0,
        Math.floor((Date.parse(state.asOf) - Date.parse(s.dueDate)) / 86400000),
      ),
    }));
  const follow = rows.find((s) => s.id === followId),
    overdueCustomers = new Set(
      rows
        .filter((s) => s.dueDate < state.asOf && s.balance > 0)
        .map((s) => s.customer.id),
    ).size;
  async function saveFollow(event: React.FormEvent) {
    event.preventDefault();
    const result = await run((draft) => {
      draft.followUps.push({
        id: `FOLLOW-${draft.followUps.length + 1}`,
        installmentId: followId,
        date,
        method,
        remarks,
        promiseDate,
        promiseAmount: Math.round((Number(promiseAmount) || 0) * 100),
      });
      return true;
    }, "Demonstration follow-up recorded. No message was sent.");
    if (result) {
      setFollowId("");
      setRemarks("");
    }
  }
  return (
    <>
      <AppPageHeader
        eyebrow="Collections / Monitoring"
        title="Collection Monitoring"
        description="Keep upcoming, due and overdue demonstration installments in view."
        actions={
          <RouteButton href="/payments/record" icon="Wallet">
            Record payment
          </RouteButton>
        }
      />
      <div className="kpi-grid">
        {[
          { title: "Expected today", value: m.expectedToday },
          { title: "Collected today", value: m.collectedToday },
          {
            title: "Remaining today",
            value: rows
              .filter((s) => s.dueDate === state.asOf)
              .reduce((n, s) => n + s.balance, 0),
          },
          {
            title: "Upcoming payments",
            value: rows
              .filter((s) => s.dueDate > state.asOf)
              .reduce((n, s) => n + s.balance, 0),
          },
          { title: "Overdue receivables", value: m.overdue },
        ].map((k) => (
          <AppKpiCard
            key={k.title}
            title={k.title}
            value={<AppFinancialAmount value={k.value} />}
            icon="CalendarDays"
            description="As of 24 Nov 2026 · Demo"
            attention={k.title === "Overdue receivables"}
          />
        ))}
        <AppKpiCard
          title="Overdue customers"
          value={overdueCustomers}
          icon="Users"
          description="With unpaid past-due installments"
        />
      </div>
      <div
        className="inline-tabs"
        role="tablist"
        aria-label="Collection categories"
      >
        {[
          "Due today",
          "Upcoming",
          "Overdue",
          "Partially paid",
          "Completed",
        ].map((value) => (
          <button
            key={value}
            role="tab"
            aria-selected={tab === value}
            onClick={() => setTab(value)}
          >
            {value}
          </button>
        ))}
      </div>
      <AppCard>
        <AppDataTable
          data={data}
          searchLabel="Search collections"
          onView={(s) => {
            setFollowId(s.id);
            setPromiseAmount((s.balance / 100).toFixed(2));
          }}
          columns={[
            {
              key: "name",
              label: "Customer",
              render: (s) => <PersonCell name={s.name} id={s.customer.id} />,
            },
            { key: "loanId", label: "Loan reference" },
            { key: "mobile", label: "Contact number" },
            {
              key: "dueDate",
              label: "Due date",
              render: (s) => shortDate(s.dueDate),
            },
            {
              key: "amount",
              label: "Expected",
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
              label: "Outstanding",
              numeric: true,
              render: (s) => <AppFinancialAmount value={s.balance} />,
            },
            { key: "daysOverdue", label: "Days overdue", numeric: true },
            {
              key: "delinquency",
              label: "Status",
              render: (s) => (
                <AppStatusBadge
                  namespace="delinquency"
                  code={s.delinquency as "Current" | "DueToday" | "Overdue"}
                />
              ),
            },
          ]}
        />
      </AppCard>
      <div className="mt-6">
        <AppChart
          title="Receivable aging"
          description="Outstanding demonstration receivables by scheduled aging bucket · PHP"
          kind="bar"
          data={agingSeries(state)}
        />
      </div>
      <AppDialog
        open={Boolean(follow)}
        onOpenChange={(open) => {
          if (!open) setFollowId("");
        }}
        title="Record a demo follow-up"
        description={
          follow
            ? `${follow.customer.name} · ${follow.loan.id}. No calls, SMS or messages will be sent.`
            : "Demonstration only."
        }
      >
        <form className="form-stack" onSubmit={saveFollow}>
          <div className="form-grid">
            <AppInput
              label="Follow-up date"
              type="date"
              value={date}
              required
              onChange={(e) => setDate(e.target.value)}
            />
            <AppSelect
              label="Contact method"
              value={method}
              onValueChange={(e) => setMethod(e)}
              options={[
                "Phone call",
                "SMS preview",
                "In-person",
                "Email preview",
              ].map((value) => ({ value, label: value }))}
            />
            <AppInput
              label="Promise to pay date"
              type="date"
              value={promiseDate}
              onChange={(e) => setPromiseDate(e.target.value)}
            />
            <AppInput
              label="Promise amount (PHP)"
              type="number"
              min="0"
              step=".01"
              value={promiseAmount}
              onChange={(e) => setPromiseAmount(e.target.value)}
            />
          </div>
          <AppTextArea
            label="Follow-up remarks"
            required
            value={remarks}
            onChange={(e) => setRemarks(e.target.value)}
          />
          {state.followUps
            .filter((f) => f.installmentId === followId)
            .map((f) => (
              <p className="small muted" key={f.id}>
                {f.date} · {f.method}: {f.remarks}
              </p>
            ))}
          <div className="form-actions">
            <AppButton variant="outline" onClick={() => setFollowId("")}>
              Cancel
            </AppButton>
            <AppButton type="submit" loading={busy}>
              Save demo follow-up
            </AppButton>
          </div>
        </form>
      </AppDialog>
    </>
  );
}

export function agingSeries(state: DemoState) {
  const rows = scheduleRows(state);
  return [
    { label: "Current", min: -Infinity, max: 0 },
    { label: "1–30 days", min: 1, max: 30 },
    { label: "31–60 days", min: 31, max: 60 },
    { label: "61–90 days", min: 61, max: 90 },
    { label: "90+ days", min: 91, max: Infinity },
  ].map((bucket) => ({
    month: bucket.label,
    expected: 0,
    collected:
      rows
        .filter((row) => {
          const days = Math.floor(
            (Date.parse(state.asOf) - Date.parse(row.dueDate)) / 86400000,
          );
          return days >= bucket.min && days <= bucket.max;
        })
        .reduce((sum, row) => sum + row.balance, 0) / 100,
  }));
}
export function extraAnalytics(state: DemoState) {
  return {
    releases: collectionSeries(state).map((row, i) => {
      const month = `2026-${String(i + 7).padStart(2, "0")}`;
      return {
        ...row,
        expected: 0,
        collected:
          state.loans
            .filter((l) => l.releaseDate?.startsWith(month))
            .reduce((sum, l) => sum + l.principal, 0) / 100,
      };
    }),
    brands: [...new Set(state.products.map((p) => p.brand))].map((brand) => ({
      month: brand,
      expected: 0,
      collected:
        state.loans
          .filter((l) => l.loanStatus)
          .flatMap((l) => l.items)
          .filter(
            (item) =>
              state.products.find((p) => p.id === item.productId)?.brand ===
              brand,
          )
          .reduce((sum, item) => sum + item.unitPrice * item.quantity, 0) / 100,
    })),
  };
}

const blankProduct = {
  name: "",
  brand: "Avon",
  category: "Personal Care",
  price: "",
  status: "Available",
  description: "Illustrative demonstration product",
  icon: "Package",
};
export function ProductsPage({
  kind = "catalog",
}: {
  kind?: "catalog" | "brands" | "categories";
}) {
  const { state } = useDemo(),
    query = useSearchParams(),
    { run, busy } = useDemoAction(),
    [search, setSearch] = React.useState(""),
    [brand, setBrand] = React.useState(query.get("brand") ?? "All"),
    [category, setCategory] = React.useState(query.get("category") ?? "All"),
    [status, setStatus] = React.useState("All"),
    [view, setView] = React.useState("grid"),
    [editing, setEditing] = React.useState<string | null>(null),
    [form, setForm] = React.useState(blankProduct);
  const brands = [...new Set(state.products.map((p) => p.brand))],
    categories = [...new Set(state.products.map((p) => p.category))],
    data = state.products.filter(
      (p) =>
        (brand === "All" || p.brand === brand) &&
        (category === "All" || p.category === category) &&
        (status === "All" || p.status === status) &&
        `${p.name} ${p.id}`.toLowerCase().includes(search.toLowerCase()),
    );
  function open(product?: Product) {
    setEditing(product?.id ?? "new");
    setForm(
      product
        ? { ...product, price: (product.price / 100).toFixed(2) }
        : blankProduct,
    );
  }
  async function save(event: React.FormEvent) {
    event.preventDefault();
    const result = await run(
      (draft) => {
        const value = { ...form, price: Math.round(Number(form.price) * 100) };
        if (
          !value.name.trim() ||
          !Number.isSafeInteger(value.price) ||
          value.price <= 0
        )
          throw Error("A product name and positive price are required.");
        if (editing === "new")
          draft.products.push({
            ...value,
            id: `PRD-${String(draft.products.length + 1).padStart(3, "0")}`,
          });
        else
          Object.assign(
            draft.products.find((p) => p.id === editing)!,
            value,
          );
        return true;
      },
      editing === "new" ? "Demo product added." : "Demo product updated.",
    );
    if (result) setEditing(null);
  }
  if (kind !== "catalog")
    return (
      <>
        <AppPageHeader
          eyebrow="Products / Organization"
          title={kind === "brands" ? "Brands" : "Categories"}
          description="Organize the fictional merchandise used in item-loan previews."
        />
        <div className="product-grid">
          {(kind === "brands" ? brands : categories).map((name) => (
            <AppCard
              key={name}
              title={name}
              description={`${state.products.filter((p) => (kind === "brands" ? p.brand : p.category) === name).length} demonstration products`}
            >
              <RouteButton
                href={`/products?${kind === "brands" ? "brand" : "category"}=${encodeURIComponent(name)}`}
                variant="outline"
                size="small"
                icon="ArrowUpRight"
              >
                View products
              </RouteButton>
            </AppCard>
          ))}
        </div>
      </>
    );
  return (
    <>
      <AppPageHeader
        eyebrow="Products / Merchandise"
        title="Product Catalog"
        description="Fictional merchandise for the item-loan experience."
        actions={
          <AppButton leadingIcon="Plus" onClick={() => open()}>
            Add product
          </AppButton>
        }
      />
      <div className="view-toolbar">
        <div>
          <AppInput
            label="Search catalog"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Product name or code"
          />
          <AppSelect
            label="Brand"
            value={brand}
            onValueChange={(e) => setBrand(e)}
            options={["All", ...brands].map((value) => ({
              value,
              label: value === "All" ? "All brands" : value,
            }))}
          />
          <AppSelect
            label="Category"
            value={category}
            onValueChange={(e) => setCategory(e)}
            options={["All", ...categories].map((value) => ({
              value,
              label: value === "All" ? "All categories" : value,
            }))}
          />
          <AppSelect
            label="Availability"
            value={status}
            onValueChange={(e) => setStatus(e)}
            options={["All", "Available", "Low stock", "Unavailable"].map(
              (value) => ({ value, label: value }),
            )}
          />
        </div>
        <div>
          <AppIconButton
            label="Grid view"
            icon="LayoutDashboard"
            onClick={() => setView("grid")}
          />
          <AppIconButton
            label="List view"
            icon="ListFilter"
            onClick={() => setView("list")}
          />
        </div>
      </div>
      {view === "grid" ? (
        <div className="product-grid">
          {data.map((product) => (
            <AppProductCard
              key={product.id}
              name={product.name}
              code={product.id}
              brand={product.brand}
              category={product.category}
              price={product.price}
              availability={product.status}
              icon={product.icon as AppIconName}
              onEdit={() => open(product)}
            />
          ))}
        </div>
      ) : (
        <AppCard>
          <AppDataTable
            data={data}
            searchLabel="Filter product list"
            onView={open}
            columns={[
              { key: "id", label: "Product code" },
              { key: "name", label: "Product name" },
              { key: "brand", label: "Brand" },
              { key: "category", label: "Category" },
              {
                key: "price",
                label: "Selling price",
                numeric: true,
                render: (p) => <AppFinancialAmount value={p.price} />,
              },
              { key: "status", label: "Availability" },
            ]}
          />
        </AppCard>
      )}
      <AppDialog
        open={editing !== null}
        onOpenChange={(open) => {
          if (!open) setEditing(null);
        }}
        title={editing === "new" ? "Add demo product" : "Edit demo product"}
        description="Generic illustrative merchandise. No real inventory service is connected."
      >
        <form className="form-stack" onSubmit={save}>
          <AppInput
            label="Product name"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            required
          />
          <div className="form-grid">
            <AppSelect
              label="Brand"
              value={form.brand}
              onValueChange={(e) => setForm({ ...form, brand: e })}
              options={["Avon", "Personal Collection", "Other merchandise"].map(
                (value) => ({ value, label: value }),
              )}
            />
            <AppSelect
              label="Category"
              value={form.category}
              onValueChange={(e) => setForm({ ...form, category: e })}
              options={[
                "Personal Care",
                "Cosmetics",
                "Fragrance",
                "Household Products",
              ].map((value) => ({ value, label: value }))}
            />
            <AppInput
              label="Selling price (PHP)"
              type="number"
              min=".01"
              step=".01"
              value={form.price}
              onChange={(e) => setForm({ ...form, price: e.target.value })}
              required
            />
            <AppSelect
              label="Availability"
              value={form.status}
              onValueChange={(e) => setForm({ ...form, status: e })}
              options={["Available", "Low stock", "Unavailable"].map(
                (value) => ({ value, label: value }),
              )}
            />
          </div>
          <AppTextArea
            label="Description"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />
          <div className="form-actions">
            <AppButton variant="outline" onClick={() => setEditing(null)}>
              Cancel
            </AppButton>
            <AppButton type="submit" loading={busy}>
              Save demo product
            </AppButton>
          </div>
        </form>
      </AppDialog>
    </>
  );
}

export function ReportsPage({ kind = "collections" }: { kind?: string }) {
  const { state } = useDemo(),
    [from, setFrom] = React.useState("2026-11-01"),
    [to, setTo] = React.useState(state.asOf),
    [customer, setCustomer] = React.useState(state.customers[0].id),
    titles: Record<string, string> = {
      collections: "Collection Report",
      loans: "Loan Register",
      aging: "Receivable Aging",
      statement: "Statement of Account",
    },
    analytics = extraAnalytics(state),
    payments = state.payments.filter(
      (p) => p.status === "Posted" && p.date >= from && p.date <= to,
    );
  return (
    <>
      <AppPageHeader
        eyebrow="Reports / Demonstration analytics"
        title={titles[kind] ?? "Reports"}
        description="Every total is derived from the shared demonstration records."
      />
      <div className="view-toolbar">
        <div>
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
          {kind === "statement" && (
            <AppCombobox
              label="Customer"
              value={customer}
              onChange={setCustomer}
              options={state.customers.map((c) => ({
                value: c.id,
                label: c.name,
                description: c.id,
              }))}
            />
          )}
        </div>
        <AppButton
          variant="outline"
          leadingIcon="Download"
          onClick={() =>
            downloadDemoText(
              "lendflow-demo-report.txt",
              `DEMONSTRATION REPORT\n${titles[kind]}\n${from} to ${to}\nOutstanding centavos: ${metrics(state).outstanding}`,
            )
          }
        >
          Export demo summary
        </AppButton>
      </div>
      <div className="screen-grid">
        {kind === "aging" ? (
          <AppChart
            title="Receivable aging"
            description="Scheduled outstanding balances · PHP"
            kind="bar"
            data={agingSeries(state)}
          />
        ) : kind === "loans" ? (
          <AppChart
            title="Loan release trend"
            description="Demonstration released principal by month · PHP"
            kind="line"
            data={analytics.releases}
          />
        ) : kind === "statement" ? (
          <AppCard title={state.customers.find((c) => c.id === customer)?.name}>
            <AppFinancialSummary
              rows={[
                {
                  label: "Outstanding balance",
                  value: state.loans
                    .filter((l) => l.customerId === customer && l.loanStatus)
                    .reduce((sum, l) => sum + loanBalance(state, l), 0),
                  emphasis: true,
                },
              ]}
            />
          </AppCard>
        ) : (
          <div className="screens-two">
            <AppChart
              title="Collection performance"
              description="Posted allocations against scheduled installments · PHP"
              kind="bar"
              data={collectionSeries(state)}
            />
            <AppChart
              title="Sales by brand · demo"
              description="Released item principal by product brand; not revenue · PHP"
              kind="bar"
              data={analytics.brands}
            />
          </div>
        )}
        <AppCard title="Detailed records">
          {kind === "collections" ? (
            <AppDataTable
              data={payments}
              columns={[
                { key: "id", label: "Payment reference" },
                { key: "date", label: "Payment date" },
                { key: "customerId", label: "Customer" },
                { key: "method", label: "Method" },
                {
                  key: "amount",
                  label: "Amount",
                  numeric: true,
                  render: (p) => <AppFinancialAmount value={p.amount} />,
                },
              ]}
              searchLabel="Search collection report"
            />
          ) : (
            <AppDataTable
              data={state.loans
                .filter(
                  (l) =>
                    (kind !== "statement" || l.customerId === customer) &&
                    l.createdAt >= from &&
                    l.createdAt <= to,
                )
                .map((l) => ({
                  ...l,
                  total: totalPayable(l),
                  balance: loanBalance(state, l),
                }))}
              columns={[
                { key: "id", label: "Loan reference" },
                { key: "customerId", label: "Customer" },
                { key: "type", label: "Loan type" },
                {
                  key: "total",
                  label: "Total payable",
                  numeric: true,
                  render: (l) => <AppFinancialAmount value={l.total} />,
                },
                {
                  key: "balance",
                  label: "Outstanding",
                  numeric: true,
                  render: (l) => <AppFinancialAmount value={l.balance} />,
                },
                {
                  key: "approvalStatus",
                  label: "Approval",
                  render: (l) => (
                    <AppStatusBadge
                      namespace="approval"
                      code={l.approvalStatus}
                    />
                  ),
                },
              ]}
              searchLabel="Search report records"
            />
          )}
        </AppCard>
      </div>
    </>
  );
}
