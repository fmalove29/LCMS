"use client";
import * as React from "react";
import {
  AppButton,
  AppInput,
  AppTextArea,
  AppPasswordInput,
  AppCurrencyInput,
  AppSelect,
  AppCard,
  AppStatusBadge,
  AppFinancialAmount,
  AppFinancialSummary,
  AppApprovalTimeline,
  AppKpiCard,
  AppLoanCard,
  AppCustomerCard,
  AppBalanceCard,
  AppDialog,
  AppStatePanel,
  AppTopLoader,
  AppPageSkeleton,
  type PageSkeletonVariant,
  AppCheckbox,
  AppSwitch,
  AppRadioGroup,
  AppRadioGroupItem,
  AppTabs,
  AppTabsList,
  AppTabsTrigger,
  AppTabsContent,
  AppProgress,
  AppCombobox,
  AppFileUpload,
  AppDataTable,
  AppChart,
  AppIcons,
  AppSheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  type ButtonVariant,
  type ButtonSize,
} from "@lendflow/react-ui";
import {
  createDemoState,
  collectionSeries,
  customerBalance,
  money,
  totalPayable,
  metrics,
  loanBalance,
} from "@lendflow/demo-data";
const demo = createDemoState();
export type PreviewSettings = {
  variant: ButtonVariant;
  size: ButtonSize;
  disabled: boolean;
  loading: boolean;
  error: boolean;
  leading: boolean;
  trailing: boolean;
  fullWidth: boolean;
};
export const defaultPreview: PreviewSettings = {
  variant: "primary",
  size: "medium",
  disabled: false,
  loading: false,
  error: false,
  leading: true,
  trailing: false,
  fullWidth: false,
};
export function PreviewContent({
  section = "buttons",
  settings = defaultPreview,
}: {
  section?: string;
  settings?: PreviewSettings;
}) {
  const [dialog, setDialog] = React.useState(false),
    [sheet, setSheet] = React.useState(false),
    [customer, setCustomer] = React.useState(demo.customers[0].id),
    [product, setProduct] = React.useState(demo.products[0].id),
    [checked, setChecked] = React.useState(true),
    [message, setMessage] = React.useState(""),
    [currencyValue, setCurrencyValue] = React.useState<number | null>(1250000),
    [tab, setTab] = React.useState("overview");
  const [selectValue, setSelectValue] = React.useState("");
  const [topLoaderActive, setTopLoaderActive] = React.useState(true);
  const [skeletonActive, setSkeletonActive] = React.useState(true);
  const [skeletonVariant, setSkeletonVariant] =
    React.useState<PageSkeletonVariant>("workspace");
  const actionProps = {
    variant: settings.variant,
    size: settings.size,
    disabled: settings.disabled,
    loading: settings.loading,
    fullWidth: settings.fullWidth,
    leadingIcon: settings.leading ? ("Plus" as const) : undefined,
    trailingIcon: settings.trailing ? ("ArrowRight" as const) : undefined,
  };
  const loan = demo.loans[0];
  if (section === "buttons" || section === "overview")
    return (
      <div className="specimen-stack">
        <div className="specimen-primary">
          <AppButton
            {...actionProps}
            onClick={() => setMessage("Demonstration action completed.")}
          >
            Create customer
          </AppButton>
          {settings.error && (
            <p className="field-error" role="alert">
              Unable to save the demonstration record. Try again.
            </p>
          )}
          <span role="status" className="specimen-feedback">
            {message}
          </span>
        </div>
        <div className="specimen-divider">
          <span>Action hierarchy</span>
        </div>
        <div className="specimen-wrap">
          {(
            [
              "primary",
              "secondary",
              "outline",
              "ghost",
              "destructive",
              "link",
            ] as const
          ).map((variant) => (
            <AppButton
              key={variant}
              variant={variant}
              disabled={settings.disabled}
              onClick={() => setMessage(`${variant} button activated.`)}
            >
              {variant[0].toUpperCase() + variant.slice(1)}
            </AppButton>
          ))}
        </div>
        <div className="specimen-wrap">
          <AppButton
            leadingIcon="ClipboardCheck"
            onClick={() => setDialog(true)}
          >
            Submit for review
          </AppButton>
          <AppButton
            variant="outline"
            leadingIcon="Download"
            onClick={() =>
              setMessage("This prototype previews receipt downloads only.")
            }
          >
            Download receipt
          </AppButton>
          <AppButton loading>Processing</AppButton>
          <AppButton disabled>Disabled</AppButton>
        </div>
        <AppDialog
          open={dialog}
          onOpenChange={setDialog}
          title="Submit demo application?"
          description="This changes demonstration state only. No actual loan application will be submitted."
          footer={
            <>
              <AppButton variant="outline" onClick={() => setDialog(false)}>
                Cancel
              </AppButton>
              <AppButton
                onClick={() => {
                  setDialog(false);
                  setMessage("Demo application submitted for review.");
                }}
              >
                Confirm demo submission
              </AppButton>
            </>
          }
        />
      </div>
    );
  if (section === "currency-input")
    return (
      <AppCurrencyInput
        label="Payment amount (PHP)"
        valueMinor={currencyValue}
        onValueChange={setCurrencyValue}
        disabled={settings.disabled}
        readOnly={false}
        required
        description="Paste ₱12,500.00 or type a decimal amount. Values are integer centavos."
        error={
          settings.error
            ? "Payment amount must be greater than zero."
            : undefined
        }
      />
    );
  if (
    [
      "inputs",
      "currency-input",
      "customer-enrollment",
      "transaction-form",
      "loan-application",
      "payment-recording",
    ].includes(section)
  )
    return (
      <form
        className="specimen-form"
        onSubmit={(e) => {
          e.preventDefault();
          setMessage("Demonstration form validated. No information was sent.");
        }}
      >
        <div className="form-grid">
          <AppInput
            label="Customer name"
            placeholder="Enter a fictional name"
            required
            disabled={settings.disabled}
            error={settings.error ? "Customer name is required." : undefined}
          />
          <AppInput
            label="Email address"
            type="email"
            placeholder="customer@demo.example"
            description="Use fictional details only."
            disabled={settings.disabled}
          />
          <AppInput
            label="Principal amount (PHP)"
            type="number"
            min="1"
            step=".01"
            defaultValue="12500.00"
            required
            disabled={settings.disabled}
            description="Demonstration amount in Philippine pesos."
          />
          <AppInput
            label="Interest rate (%)"
            type="number"
            defaultValue="3.00"
            readOnly
            description="Flat demo charge per whole loan term."
          />
          <AppInput
            label="First due date"
            type="date"
            defaultValue="2026-11-30"
          />
          <AppSelect
            label="Payment frequency"
            value={tab === "weekly" ? "weekly" : "monthly"}
            onValueChange={(e) => setTab(e)}
            options={[
              { value: "monthly", label: "Monthly" },
              { value: "weekly", label: "Weekly" },
            ]}
          />
          <AppPasswordInput
            label="Demo password"
            autoComplete="new-password"
            placeholder="Fictional credentials only"
          />
          <AppInput
            label="Mobile number"
            type="tel"
            placeholder="09XX *** 1234"
          />
        </div>
        <AppTextArea label="Remarks" placeholder="Add demonstration notes…" />
        <div className="specimen-wrap">
          <AppButton
            type="submit"
            disabled={settings.disabled}
            loading={settings.loading}
          >
            Validate demo form
          </AppButton>
          <AppButton
            variant="outline"
            type="reset"
            onClick={() => setMessage("")}
          >
            Reset fields
          </AppButton>
        </div>
        <p role="status">{message}</p>
      </form>
    );
  if (section === "skeleton")
    return (
      <div className="specimen-stack">
        <AppSelect
          label="Page layout"
          value={skeletonVariant}
          onValueChange={(value) =>
            setSkeletonVariant(value as PageSkeletonVariant)
          }
          options={[
            { value: "workspace", label: "Workspace" },
            { value: "account", label: "Account" },
            { value: "form", label: "Form" },
          ]}
        />
        <AppButton
          variant="outline"
          disabled={settings.disabled || settings.loading}
          onClick={() => setSkeletonActive((active) => !active)}
        >
          {skeletonActive ? "Finish loading" : "Start loading"}
        </AppButton>
        {skeletonActive || settings.loading ? (
          <AppPageSkeleton
            variant={skeletonVariant}
            label="Loading demonstration page"
          />
        ) : (
          <p role="status">Demonstration page ready.</p>
        )}
      </div>
    );
  if (section === "top-loader")
    return (
      <div className="specimen-stack">
        {(topLoaderActive || settings.loading) && (
          <AppTopLoader label="Loading demonstration page" />
        )}
        <p role="status">
          {topLoaderActive || settings.loading
            ? "Loading demonstration page…"
            : "Demonstration page ready."}
        </p>
        <AppButton
          variant="outline"
          disabled={settings.disabled || settings.loading}
          onClick={() => setTopLoaderActive((active) => !active)}
        >
          {topLoaderActive ? "Finish loading" : "Start loading"}
        </AppButton>
      </div>
    );
  if (section === "select")
    return (
      <div className="specimen-stack">
        <AppSelect
          label="Payment method"
          placeholder="Choose a payment method"
          value={selectValue}
          onValueChange={setSelectValue}
          disabled={settings.disabled || settings.loading}
          description={
            settings.loading
              ? "Loading payment methods…"
              : "Choose how this demonstration payment was received."
          }
          error={
            settings.error
              ? "Choose a payment method before continuing."
              : undefined
          }
          options={[
            { value: "cash", label: "Cash" },
            { value: "bank", label: "Bank Transfer" },
            { value: "gcash", label: "GCash" },
            { value: "maya", label: "Maya" },
            { value: "check", label: "Check (unavailable)", disabled: true },
          ]}
        />
        <p role="status">
          {selectValue
            ? `Selected: ${selectValue}`
            : "No payment method selected."}
        </p>
        <AppButton
          variant="outline"
          onClick={() => setSelectValue("")}
          disabled={settings.disabled || settings.loading || !selectValue}
        >
          Clear selection
        </AppButton>
      </div>
    );
  if (section === "selection-controls")
    return (
      <div className="specimen-stack">
        <label className="control-label">
          <AppCheckbox
            checked={checked}
            disabled={settings.disabled}
            onCheckedChange={(v) => setChecked(Boolean(v))}
          />
          Require password change at next sign in
        </label>
        <label className="control-label">
          <AppSwitch
            checked={checked}
            disabled={settings.disabled}
            onCheckedChange={setChecked}
          />
          Enable balance masking
        </label>
        <AppRadioGroup defaultValue="cash" aria-label="Loan type">
          <label className="control-label">
            <AppRadioGroupItem value="cash" />
            Cash loan
          </label>
          <label className="control-label">
            <AppRadioGroupItem value="item" />
            Item loan
          </label>
        </AppRadioGroup>
        <AppSelect
          label="Account status"
          options={[
            { value: "active", label: "Active" },
            { value: "disabled", label: "Disabled" },
          ]}
          disabled={settings.disabled}
        />
      </div>
    );
  if (["badges", "data-display"].includes(section))
    return (
      <div className="specimen-stack">
        <div className="specimen-wrap">
          {(
            ["Open", "ForReview", "Approved", "Rejected", "Cancelled"] as const
          ).map((code) => (
            <AppStatusBadge key={code} namespace="approval" code={code} />
          ))}
        </div>
        <div className="specimen-wrap">
          {(["Active", "Completed", "WrittenOff"] as const).map((code) => (
            <AppStatusBadge
              key={code}
              namespace="loan"
              code={code}
              variant="outline"
            />
          ))}
        </div>
        <div className="specimen-wrap">
          {(
            ["Pending", "PartiallyPaid", "Paid", "Posted", "Reversed"] as const
          ).map((code) => (
            <AppStatusBadge
              key={code}
              namespace="payment"
              code={code}
              variant="solid"
            />
          ))}
        </div>
        <div className="specimen-wrap">
          {(["Current", "DueToday", "Overdue"] as const).map((code) => (
            <AppStatusBadge key={code} namespace="delinquency" code={code} />
          ))}
        </div>
      </div>
    );
  if (["dialogs", "approval-screen", "loan-approval"].includes(section))
    return (
      <div className="specimen-primary">
        <AppButton leadingIcon="CircleCheck" onClick={() => setDialog(true)}>
          Preview approval dialog
        </AppButton>
        <AppDialog
          open={dialog}
          onOpenChange={setDialog}
          title="Approve demo application"
          description="Review the details before confirming. This is a synthetic transaction."
          footer={
            <>
              <AppButton variant="outline" onClick={() => setDialog(false)}>
                Cancel
              </AppButton>
              <AppButton
                onClick={() => {
                  setDialog(false);
                  setMessage("Demo application approved.");
                }}
              >
                Approve demo application
              </AppButton>
            </>
          }
        >
          <AppFinancialSummary
            rows={[
              { label: "Principal amount", value: loan.principal },
              {
                label: "Total payable",
                value: totalPayable(loan),
                emphasis: true,
              },
            ]}
          />
          <AppTextArea
            label="Approval remarks"
            placeholder="Optional demo remarks"
          />
        </AppDialog>
        <p role="status">{message}</p>
      </div>
    );
  if (section === "sheets")
    return (
      <div className="specimen-primary">
        <AppButton
          variant="outline"
          leadingIcon="ListFilter"
          onClick={() => setSheet(true)}
        >
          Open filter sheet
        </AppButton>
        <AppSheet open={sheet} onOpenChange={setSheet}>
          <SheetContent>
            <SheetHeader>
              <SheetTitle>Filter loan applications</SheetTitle>
              <SheetDescription>
                Choose filters for this demonstration.
              </SheetDescription>
            </SheetHeader>
            <div className="p-6 grid gap-4">
              <AppSelect
                label="Loan type"
                options={[
                  { value: "all", label: "All loan types" },
                  { value: "cash", label: "Cash loans" },
                  { value: "item", label: "Item loans" },
                ]}
              />
              <AppInput label="From date" type="date" />
              <AppInput label="To date" type="date" />
              <AppButton
                onClick={() => {
                  setSheet(false);
                  setMessage("Demonstration filters applied.");
                }}
              >
                Apply filters
              </AppButton>
            </div>
          </SheetContent>
        </AppSheet>
        <p role="status">{message}</p>
      </div>
    );
  if (["tabs", "navigation"].includes(section))
    return (
      <AppTabs defaultValue="overview">
        <AppTabsList>
          <AppTabsTrigger value="overview">Overview</AppTabsTrigger>
          <AppTabsTrigger value="schedule">Schedule</AppTabsTrigger>
          <AppTabsTrigger value="history">History</AppTabsTrigger>
        </AppTabsList>
        <AppTabsContent value="overview">
          <AppFinancialSummary
            rows={[
              { label: "Principal", value: loan.principal },
              {
                label: "Total payable",
                value: totalPayable(loan),
                emphasis: true,
              },
            ]}
          />
        </AppTabsContent>
        <AppTabsContent value="schedule">
          {loan.schedule.map((s) => (
            <div className="detail-row" key={s.id}>
              <span>Installment {s.number}</span>
              <span>{s.dueDate}</span>
              <AppFinancialAmount value={s.amount} />
            </div>
          ))}
        </AppTabsContent>
        <AppTabsContent value="history">
          <AppApprovalTimeline events={loan.history} />
        </AppTabsContent>
      </AppTabs>
    );
  if (section === "feedback")
    return (
      <AppStatePanel
        kind={settings.loading ? "loading" : settings.error ? "error" : "empty"}
        title={
          settings.loading
            ? "Loading demonstration data"
            : settings.error
              ? "Unable to load customer information"
              : "No loan applications yet"
        }
        description={
          settings.error
            ? "The simulated request failed. Refresh to try again."
            : "Create a demonstration loan application for an enrolled customer."
        }
        onRetry={() => setMessage("Retry demonstration completed.")}
      />
    );
  if (
    [
      "data-tables",
      "master-list",
      "payment-schedule",
      "payment-allocation",
    ].includes(section)
  )
    return (
      <AppDataTable
        data={loan.schedule.map((s) => ({
          ...s,
          id: s.id,
          name: `Installment ${s.number}`,
        }))}
        columns={[
          { key: "name", label: "Installment" },
          { key: "dueDate", label: "Due date" },
          {
            key: "amount",
            label: "Amount due",
            numeric: true,
            render: (r) => <AppFinancialAmount value={r.amount} />,
          },
        ]}
        state={
          settings.loading ? "loading" : settings.error ? "error" : "ready"
        }
        onRetry={() => setMessage("Table refreshed.")}
        searchLabel="Search installments"
      />
    );
  if (["charts", "reports", "collection-monitoring"].includes(section))
    return (
      <AppChart
        data={collectionSeries(demo)}
        kind={tab === "bar" ? "bar" : "area"}
        state={
          settings.loading ? "loading" : settings.error ? "error" : "ready"
        }
        title="Collections vs expected"
      />
    );
  if (section === "customer-selector" || section === "product-selector")
    return section === "customer-selector" ? (
      <AppCombobox
        label="Customer"
        value={customer}
        onChange={setCustomer}
        disabled={settings.disabled}
        options={demo.customers.map((c) => ({
          value: c.id,
          label: c.name,
          description: `${c.id} · Outstanding ${money(customerBalance(demo, c.id))}`,
        }))}
      />
    ) : (
      <AppCombobox
        label="Product"
        value={product}
        onChange={setProduct}
        disabled={settings.disabled}
        options={demo.products.map((p) => ({
          value: p.id,
          label: p.name,
          description: `${p.brand} · ${money(p.price)}`,
        }))}
      />
    );
  if (section === "approval-timeline" || section === "transaction-details")
    return <AppApprovalTimeline events={loan.history} />;
  if (section === "transaction-header")
    return (
      <div className="specimen-stack">
        <div className="specimen-wrap">
          <strong>{loan.id}</strong>
          <AppStatusBadge namespace="approval" code="Open" />
        </div>
        <p>Amara Dela Cruz · Cash loan</p>
        <div className="specimen-wrap">
          <AppButton {...actionProps}>Save demo draft</AppButton>
          <AppButton variant="outline" onClick={() => setDialog(true)}>
            Submit for review
          </AppButton>
        </div>
      </div>
    );
  if (section === "financial-summary")
    return (
      <AppFinancialSummary
        rows={[
          { label: "Principal amount", value: loan.principal },
          { label: "Interest · 3% per term", value: loan.interest },
          { label: "Other fees", value: 0 },
          { label: "Total payable", value: totalPayable(loan), emphasis: true },
        ]}
      />
    );
  if (section === "login")
    return (
      <form
        className="specimen-form"
        onSubmit={(e) => {
          e.preventDefault();
          setMessage(
            "Demo sign-in complete. No authentication request was sent.",
          );
        }}
      >
        <AppInput label="Username" defaultValue="demo.amara" required />
        <AppPasswordInput
          label="Password"
          defaultValue="DemoOnly123!"
          required
        />
        <AppButton type="submit" fullWidth loading={settings.loading}>
          Sign in to demo
        </AppButton>
        <p role="status">{message}</p>
      </form>
    );
  if (section === "kpi-card" || section === "dashboard")
    return (
      <AppKpiCard
        title="Outstanding receivables"
        value={<AppFinancialAmount value={metrics(demo).outstanding} />}
        icon="Wallet"
        description="As of 24 Nov 2026 · Demonstration"
      />
    );
  if (section === "customer-card" || section === "customer-profile")
    return (
      <AppCustomerCard
        name="Amara Dela Cruz"
        reference="CUS-0001"
        status={
          <span className="status-badge status-success status-soft">
            Active
          </span>
        }
        balance={customerBalance(demo, "CUS-0001")}
        creditLimit={7500000}
        onView={() => setMessage("Demonstration customer selected.")}
      />
    );
  if (["mobile-dashboard", "mobile-application"].includes(section))
    return (
      <div className="mobile-specimen">
        <div className="specimen-wrap">
          <span className="brand-symbol">
            <AppIcons.Landmark />
          </span>
          <strong>LendFlow</strong>
        </div>
        <p>Welcome back, Amara</p>
        <AppCard title="Outstanding balance">
          <AppFinancialAmount large value={customerBalance(demo, "CUS-0001")} />
          <p className="muted">Across your active demonstration loans</p>
        </AppCard>
        <div className="specimen-wrap">
          <AppButton variant="outline" leadingIcon="Banknote">
            My loans
          </AppButton>
          <AppButton variant="outline" leadingIcon="Receipt">
            Payment history
          </AppButton>
        </div>
      </div>
    );
  return (
    <AppLoanCard
      reference={loan.id}
      title={`${loan.type} loan`}
      status={<AppStatusBadge namespace="loan" code="Active" />}
      totalPayable={totalPayable(loan)}
      remaining={loanBalance(demo, loan)}
      state={
        settings.loading ? "loading" : settings.disabled ? "disabled" : "ready"
      }
      onView={() => setMessage("Demonstration loan selected.")}
    />
  );
}
