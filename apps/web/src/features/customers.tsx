"use client";
import * as React from "react";
import Link from "../layout/route-link";
import { useRouter, useSearchParams } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  AppPageHeader,
  AppButton,
  AppCard,
  AppDataTable,
  AppInput,
  AppSelect,
  AppTextArea,
  AppCheckbox,
  AppFileUpload,
  AppFinancialAmount,
  AppKpiCard,
  AppStatusBadge,
  AppDialog,
  AppStatePanel,
  AppApprovalTimeline,
} from "@lendflow/react-ui";
import {
  customerBalance,
  customerLoans,
  createCustomer,
  loanBalance,
  installmentPaid,
  totalPayable,
  shortDate,
  type Customer,
} from "@lendflow/demo-data";
import { useDemo } from "../demo/provider";
import {
  DemoBanner,
  RouteButton,
  PersonCell,
  useDemoAction,
  downloadDemoText,
} from "./common";

export function CustomersPage() {
  const { state } = useDemo(),
    router = useRouter();
  const data = state.customers.map((c) => ({
    ...c,
    balance: customerBalance(state, c.id),
    activeLoans: customerLoans(state, c.id).filter(
      (l) => l.loanStatus === "Active",
    ).length,
  }));
  return (
    <>
      <AppPageHeader
        eyebrow="Customers / Directory"
        title="Customers"
        description="A complete view of your enrolled demonstration customers."
        actions={
          <RouteButton href="/customers/enrollment" icon="Plus">
            Enroll customer
          </RouteButton>
        }
      />
      <AppCard>
        <AppDataTable
          data={data}
          searchLabel="Search customers"
          filterKey="accountStatus"
          filterOptions={["Active", "Disabled"]}
          columns={[
            {
              key: "name",
              label: "Customer",
              render: (c) => <PersonCell name={c.name} id={c.id} />,
            },
            { key: "mobile", label: "Mobile number" },
            { key: "activeLoans", label: "Active loans", numeric: true },
            {
              key: "balance",
              label: "Outstanding balance",
              numeric: true,
              render: (c) => <AppFinancialAmount value={c.balance} />,
            },
            { key: "creditStatus", label: "Credit status" },
            {
              key: "accountStatus",
              label: "Account status",
              render: (c) => (
                <span className="status-badge status-success status-soft">
                  {c.accountStatus}
                </span>
              ),
            },
          ]}
          onView={(c) => router.push(`/customers/profile?id=${c.id}`)}
        />
      </AppCard>
    </>
  );
}

const customerSchema = z.object({
  firstName: z.string().trim().min(1, "First name is required."),
  middleName: z.string(),
  lastName: z.string().trim().min(1, "Last name is required."),
  suffix: z.string(),
  birthDate: z.string().min(1, "Birth date is required."),
  civilStatus: z.string(),
  mobile: z.string().min(7, "Enter a demonstration mobile number."),
  email: z.email("Enter a valid fictional email address."),
  address: z.string().min(1, "Complete address is required."),
  barangay: z.string(),
  municipality: z.string(),
  province: z.string(),
  employment: z.string(),
  employer: z.string(),
  occupation: z.string(),
  monthlyIncome: z.number().min(0, "Income cannot be negative."),
  creditLimit: z.number().min(0, "Credit limit cannot be negative."),
  creditStatus: z.string(),
  enrollmentDate: z.string(),
  username: z
    .string()
    .min(3, "Use at least 3 characters for the demo username."),
  accountStatus: z.string(),
});
type CustomerValues = z.infer<typeof customerSchema>;
export function CustomerFormPage() {
  const { state } = useDemo(),
    query = useSearchParams(),
    router = useRouter(),
    existing = state.customers.find((c) => c.id === query.get("id")),
    { run, busy } = useDemoAction();
  const [created, setCreated] = React.useState<Customer | null>(null),
    [password, setPassword] = React.useState(""),
    [requireChange, setRequireChange] = React.useState(true),
    summary = React.useRef<HTMLDivElement>(null);
  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isDirty },
    reset,
  } = useForm<CustomerValues>({
    resolver: zodResolver(customerSchema),
    defaultValues: existing
      ? {
          ...existing,
          middleName: "",
          suffix: "",
          monthlyIncome: existing.monthlyIncome / 100,
          creditLimit: existing.creditLimit / 100,
        }
      : {
          firstName: "",
          middleName: "",
          lastName: "",
          suffix: "",
          birthDate: "1990-01-01",
          civilStatus: "Single",
          mobile: "09XX *** 1234",
          email: "",
          address: "",
          barangay: "Sample Barangay",
          municipality: "Demo City",
          province: "Sample Province",
          employment: "Employed",
          employer: "Example Company",
          occupation: "",
          monthlyIncome: 35000,
          creditLimit: 50000,
          creditStatus: "Good standing",
          enrollmentDate: state.asOf,
          username: "",
          accountStatus: "Active",
        },
  });
  React.useEffect(() => {
    if (!isDirty) return;
    const listener = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", listener);
    return () => window.removeEventListener("beforeunload", listener);
  }, [isDirty]);
  async function submit(values: CustomerValues) {
    const result = await run(
      (draft) => {
        const input = {
          ...values,
          monthlyIncome: Math.round(values.monthlyIncome * 100),
          creditLimit: Math.round(values.creditLimit * 100),
        };
        if (existing) {
          const c = draft.customers.find((c) => c.id === existing.id)!;
          Object.assign(c, input, {
            name: `${values.firstName} ${values.lastName}`,
          });
          return c;
        }
        return createCustomer(draft, input);
      },
      existing
        ? "Demo customer updated."
        : "Demo customer successfully enrolled.",
    );
    if (result) {
      reset(values);
      setCreated(result);
    }
  }
  const field = (
    name: keyof CustomerValues,
    label: string,
    type = "text",
    required = false,
  ) => (
    <AppInput
      key={name}
      label={label}
      type={type}
      required={required}
      {...register(
        name,
        type === "number" ? { valueAsNumber: true } : undefined,
      )}
      error={errors[name]?.message}
    />
  );
  return (
    <>
      <AppPageHeader
        eyebrow="Customers / Enrollment"
        title={existing ? "Edit customer" : "Customer Enrollment"}
        description="Enroll a fictional customer and preview their account details."
        actions={
          <RouteButton href="/customers" variant="outline" icon="ArrowLeft">
            Back to list
          </RouteButton>
        }
      />
      <DemoBanner />{" "}
      <form
        noValidate
        onSubmit={handleSubmit(submit, () =>
          setTimeout(() => summary.current?.focus(), 0),
        )}
      >
        {Object.keys(errors).length > 0 && (
          <div
            className="form-error-summary"
            ref={summary}
            tabIndex={-1}
            role="alert"
          >
            <h2>Review the highlighted fields</h2>
            <ul>
              {Object.entries(errors).map(([key, error]) => (
                <li key={key}>{error.message}</li>
              ))}
            </ul>
          </div>
        )}
        <div className="transaction-grid">
          <div className="form-stack">
            <section className="form-section">
              <h2>Personal information</h2>
              <p>Basic details for the demonstration customer record.</p>
              <div className="form-grid">
                {field("firstName", "First name", "text", true)}
                {field("middleName", "Middle name")}
                {field("lastName", "Last name", "text", true)}
                {field("suffix", "Suffix")}
                {field("birthDate", "Birth date", "date", true)}
                <Controller
                  control={control}
                  name={"civilStatus"}
                  render={({ field }) => (
                    <AppSelect
                      label="Civil status"
                      value={field.value}
                      onValueChange={field.onChange}
                      name={field.name}
                      onBlur={field.onBlur}
                      ref={field.ref}
                      options={[
                        "Single",
                        "Married",
                        "Widowed",
                        "Separated",
                      ].map((value) => ({ value, label: value }))}
                    />
                  )}
                />
                <div className="full-span">
                  <AppFileUpload label="Profile photo" accept="image/*" />
                </div>
              </div>
            </section>
            <section className="form-section">
              <h2>Contact information</h2>
              <p>
                Use fictional contact details; this prototype sends no messages.
              </p>
              <div className="form-grid">
                {field("mobile", "Mobile number", "tel", true)}
                {field("email", "Email address", "email", true)}
                <div className="full-span">
                  <AppTextArea
                    label="Complete address"
                    required
                    {...register("address")}
                    error={errors.address?.message}
                  />
                </div>
                {field("barangay", "Barangay")}
                {field("municipality", "Municipality")}
                {field("province", "Province")}
              </div>
            </section>
            <section className="form-section">
              <h2>Employment information</h2>
              <p>
                Illustrative details only. No credit decisions are performed.
              </p>
              <div className="form-grid">
                <Controller
                  control={control}
                  name={"employment"}
                  render={({ field }) => (
                    <AppSelect
                      label="Employment status"
                      value={field.value}
                      onValueChange={field.onChange}
                      name={field.name}
                      onBlur={field.onBlur}
                      ref={field.ref}
                      options={[
                        "Employed",
                        "Self-employed",
                        "Retired",
                        "Other",
                      ].map((value) => ({ value, label: value }))}
                    />
                  )}
                />
                {field("employer", "Employer")}
                {field("occupation", "Occupation")}
                {field("monthlyIncome", "Monthly income (PHP)", "number")}
              </div>
            </section>
            <section className="form-section">
              <h2>Credit information</h2>
              <p>
                These amounts are demonstration limits, not approved lending
                policy.
              </p>
              <div className="form-grid">
                {field("creditLimit", "Credit limit (PHP)", "number")}
                <Controller
                  control={control}
                  name={"creditStatus"}
                  render={({ field }) => (
                    <AppSelect
                      label="Credit status"
                      value={field.value}
                      onValueChange={field.onChange}
                      name={field.name}
                      onBlur={field.onBlur}
                      ref={field.ref}
                      options={[
                        "Good standing",
                        "For review",
                        "Restricted",
                      ].map((value) => ({ value, label: value }))}
                    />
                  )}
                />
                {field("enrollmentDate", "Enrollment date", "date")}
              </div>
            </section>
            <section className="form-section">
              <h2>Account credentials</h2>
              <p>
                Fictional credentials are shown only in this simulated creation
                flow.
              </p>
              <div className="form-grid">
                {field("username", "Demo username", "text", true)}
                <Controller
                  control={control}
                  name={"accountStatus"}
                  render={({ field }) => (
                    <AppSelect
                      label="Account status"
                      value={field.value}
                      onValueChange={field.onChange}
                      name={field.name}
                      onBlur={field.onBlur}
                      ref={field.ref}
                      options={["Active", "Disabled"].map((value) => ({
                        value,
                        label: value,
                      }))}
                    />
                  )}
                />
              </div>
              <div className="specimen-wrap mt-4">
                <AppButton
                  variant="outline"
                  onClick={() => setPassword("DemoOnly123!")}
                >
                  Generate temporary demo password
                </AppButton>
                {password && (
                  <code className="small">{password} · fictional only</code>
                )}
              </div>
              <label className="control-label mt-4">
                <AppCheckbox
                  checked={requireChange}
                  onCheckedChange={(v) => setRequireChange(Boolean(v))}
                />
                Require password change at first demo sign in
              </label>
            </section>
            <section className="form-section">
              <h2>Attachments</h2>
              <p>Local previews only. No documents are uploaded or stored.</p>
              <div className="form-grid">
                <AppFileUpload label="Valid ID preview" accept="image/*,.pdf" />
                <AppFileUpload label="Supporting document previews" multiple />
              </div>
            </section>
          </div>
          <aside className="transaction-aside">
            <AppCard title="Enrollment checklist">
              <div className="detail-row">
                <span>Personal details</span>
                <span>Required</span>
              </div>
              <div className="detail-row">
                <span>Contact details</span>
                <span>Required</span>
              </div>
              <div className="detail-row">
                <span>Demo credentials</span>
                <span>Required</span>
              </div>
              <p className="muted small mt-4">
                All information stays in demonstration memory. Reset Demo
                restores the original records.
              </p>
            </AppCard>
            <AppCard title="Clear by design">
              <p className="muted small">
                Customer details, loan history and payment schedules share one
                record in the prototype.
              </p>
            </AppCard>
          </aside>
        </div>
        <div className="form-actions">
          <RouteButton href="/customers" variant="outline">
            Cancel
          </RouteButton>
          <AppButton type="submit" loading={busy} leadingIcon="Plus">
            {existing ? "Update demo customer" : "Create demo customer"}
          </AppButton>
        </div>
      </form>
      <AppDialog
        open={Boolean(created)}
        onOpenChange={(open) => {
          if (!open) setCreated(null);
        }}
        title={
          existing ? "Demo customer updated" : "Customer successfully enrolled"
        }
        description="This is a simulated account. No authentication service or message delivery was used."
        footer={
          <AppButton
            onClick={() => router.push(`/customers/profile?id=${created?.id}`)}
          >
            View customer profile
          </AppButton>
        }
      >
        {created && (
          <>
            <dl className="detail-grid">
              <div>
                <dt>Customer number</dt>
                <dd>{created.id}</dd>
              </div>
              <div>
                <dt>Customer name</dt>
                <dd>{created.name}</dd>
              </div>
              <div>
                <dt>Demo username</dt>
                <dd>{created.username}</dd>
              </div>
              {password && (
                <div>
                  <dt>Fictional temporary password</dt>
                  <dd>{password}</dd>
                </div>
              )}
            </dl>
          </>
        )}
      </AppDialog>
    </>
  );
}

export function CustomerProfilePage() {
  const { state } = useDemo(),
    query = useSearchParams(),
    customer =
      state.customers.find((c) => c.id === query.get("id")) ??
      state.customers[0],
    [tab, setTab] = React.useState("Overview"),
    [resetOpen, setResetOpen] = React.useState(false);
  if (!customer)
    return (
      <AppStatePanel
        title="No customer selected"
        description="Enroll a demonstration customer to view a profile."
      />
    );
  const loans = customerLoans(state, customer.id),
    balance = customerBalance(state, customer.id),
    paid = loans.reduce(
      (sum, l) =>
        sum + l.schedule.reduce((n, s) => n + installmentPaid(state, s.id), 0),
      0,
    ),
    overdue = loans
      .flatMap((l) => l.schedule)
      .filter((s) => s.dueDate < state.asOf)
      .reduce((sum, s) => sum + s.amount - installmentPaid(state, s.id), 0),
    payments = state.payments.filter((p) => p.customerId === customer.id);
  return (
    <>
      <div className="profile-identity">
        <span className="person-avatar">
          {customer.firstName[0]}
          {customer.lastName[0]}
        </span>
        <div>
          <p className="eyebrow">Customer profile</p>
          <h1>{customer.name}</h1>
          <p>
            {customer.id} · {customer.accountStatus}
          </p>
        </div>
        <div className="profile-actions">
          <RouteButton
            href={`/customers/enrollment?id=${customer.id}`}
            variant="outline"
            icon="Pencil"
          >
            Edit customer
          </RouteButton>
          <RouteButton
            href={`/loans/application?customer=${customer.id}`}
            icon="Plus"
          >
            Create application
          </RouteButton>
        </div>
      </div>
      <div className="kpi-grid">
        {[
          { title: "Credit limit", value: customer.creditLimit },
          {
            title: "Available credit",
            value: Math.max(0, customer.creditLimit - balance),
          },
          { title: "Outstanding balance", value: balance },
          { title: "Total paid", value: paid },
          { title: "Overdue amount", value: overdue },
        ].map((k) => (
          <AppKpiCard
            key={k.title}
            title={k.title}
            value={<AppFinancialAmount value={k.value} />}
            icon="Wallet"
            description="Demonstration account"
          />
        ))}
        <AppKpiCard
          title="Active loans"
          value={loans.filter((l) => l.loanStatus === "Active").length}
          icon="Banknote"
          description="Released demonstration loans"
        />
      </div>
      <div
        className="inline-tabs"
        role="tablist"
        aria-label="Customer information"
      >
        {[
          "Overview",
          "Loan applications",
          "Active loans",
          "Payment schedule",
          "Payment history",
          "Statement of account",
          "Documents",
          "Activity history",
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
      {tab === "Overview" ? (
        <div className="screens-two">
          <AppCard title="Personal & contact details">
            <dl className="detail-grid">
              {[
                ["Customer number", customer.id],
                ["Email", customer.email],
                ["Mobile number", customer.mobile],
                ["Address", customer.address],
                ["Employment", customer.employment],
                ["Credit status", customer.creditStatus],
              ].map(([label, value]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
          </AppCard>
          <AppCard title="Account actions">
            <div className="specimen-wrap">
              <RouteButton
                href={`/payments/record?customer=${customer.id}`}
                icon="Wallet"
              >
                Record demo payment
              </RouteButton>
              <AppButton variant="outline" onClick={() => setResetOpen(true)}>
                Preview password reset
              </AppButton>
            </div>
            <p className="small muted mt-4">
              Actions affect the fictional account only. No reset messages are
              sent.
            </p>
          </AppCard>
        </div>
      ) : tab === "Loan applications" || tab === "Active loans" ? (
        <AppCard>
          <AppDataTable
            data={state.loans.filter(
              (l) =>
                l.customerId === customer.id &&
                (tab !== "Active loans" || l.loanStatus === "Active"),
            )}
            columns={[
              {
                key: "id",
                label: "Loan reference",
                render: (l) => (
                  <Link
                    className="record-link"
                    href={`/loans/application?id=${l.id}`}
                  >
                    {l.id}
                  </Link>
                ),
              },
              { key: "type", label: "Type" },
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
                  <AppStatusBadge
                    namespace="approval"
                    code={l.approvalStatus}
                  />
                ),
              },
            ]}
            searchLabel="Search customer loans"
          />
        </AppCard>
      ) : tab === "Payment history" ? (
        <AppCard>
          <AppDataTable
            data={payments}
            columns={[
              {
                key: "id",
                label: "Payment",
                render: (p) => (
                  <Link
                    href={`/payments/record?id=${p.id}`}
                    className="record-link"
                  >
                    {p.id}
                  </Link>
                ),
              },
              { key: "date", label: "Date", render: (p) => shortDate(p.date) },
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
            searchLabel="Search payment history"
          />
        </AppCard>
      ) : tab === "Payment schedule" ? (
        <AppCard>
          <AppDataTable
            data={loans.flatMap((l) =>
              l.schedule.map((s) => ({
                ...s,
                loanId: l.id,
                paid: installmentPaid(state, s.id),
              })),
            )}
            columns={[
              { key: "loanId", label: "Loan" },
              { key: "number", label: "Installment", numeric: true },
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
            ]}
            searchLabel="Search schedule"
          />
        </AppCard>
      ) : tab === "Activity history" ? (
        <AppCard title="Account activity">
          <AppApprovalTimeline events={loans.flatMap((l) => l.history)} />
        </AppCard>
      ) : tab === "Documents" ? (
        <AppCard title="Document previews">
          <AppStatePanel
            title="No uploaded documents"
            description="This prototype keeps file previews on your device and stores no documents."
          />
        </AppCard>
      ) : (
        <AppCard
          title="Demonstration statement of account"
          action={
            <AppButton
              variant="outline"
              leadingIcon="Download"
              onClick={() =>
                downloadDemoText(
                  "lendflow-demo-statement.txt",
                  `DEMONSTRATION ONLY\n${customer.name}\nOutstanding centavos: ${balance}\nTotal paid centavos: ${paid}`,
                )
              }
            >
              Download demo statement
            </AppButton>
          }
        >
          <p className="muted small">
            As of {shortDate(state.asOf)} · Synthetic records only
          </p>
          {loans.map((l) => (
            <div className="detail-row" key={l.id}>
              <span>{l.id}</span>
              <AppFinancialAmount value={loanBalance(state, l)} />
            </div>
          ))}
        </AppCard>
      )}
      <AppDialog
        open={resetOpen}
        onOpenChange={setResetOpen}
        title="Demonstration password reset"
        description="No password or authentication service will be changed. This is a preview of the administrator confirmation flow."
        footer={
          <AppButton onClick={() => setResetOpen(false)}>
            Close preview
          </AppButton>
        }
      />
    </>
  );
}
