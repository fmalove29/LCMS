"use client";
import * as React from "react";
import { useSearchParams } from "next/navigation";
import {
  AppPageHeader,
  AppCard,
  AppInput,
  AppPasswordInput,
  AppTextArea,
  AppSelect,
  AppCurrencyInput,
  AppButton,
  AppDataTable,
  AppFinancialAmount,
  AppStatusBadge,
  AppFinancialSummary,
} from "@lendflow/react-ui";
import { customerBalance, customerLoans, money } from "@lendflow/demo-data";
import { useWorkspace } from "./workspace-provider";
import {
  LiveLink,
  useLendingAction,
  ActionError,
  StaffOnly,
  NotFound,
} from "./common";
import type { LiveCustomer } from "../domain/lending-repository";
export function LiveCustomersPage({ route }: { route: string }) {
  const { state } = useWorkspace(),
    id = useSearchParams().get("id"),
    customer = state.customers.find((c) => c.id === id);
  if (route.endsWith("enrollment")) {
    if (!state.isStaff) return <StaffOnly />;
    if (id && !customer) return <NotFound />;
    return <CustomerEditor key={customer?.id ?? "new"} customer={customer} />;
  }
  if (route.endsWith("profile")) {
    if (!customer) return <NotFound />;
    const loans = customerLoans(state, customer.id);
    return (
      <>
        <AppPageHeader
          title={customer.name}
          description={customer.id}
          actions={
            state.isStaff && (
              <LiveLink
                href={`/customers/enrollment?id=${customer.id}`}
                variant="outline"
              >
                Edit customer
              </LiveLink>
            )
          }
        />
        <div className="screens-two">
          <AppCard title="Customer information">
            <dl className="detail-grid">
              <div>
                <dt>Email</dt>
                <dd>{customer.email || "—"}</dd>
              </div>
              <div>
                <dt>Mobile</dt>
                <dd>{customer.mobile || "—"}</dd>
              </div>
              <div>
                <dt>Address</dt>
                <dd>{customer.address || "—"}</dd>
              </div>
              <div>
                <dt>Portal access</dt>
                <dd>
                  {customer.authUserId
                    ? "Linked to Supabase Auth"
                    : "Not linked"}
                </dd>
              </div>
            </dl>
            <AppStatusBadge
              namespace="account"
              code={
                customer.accountStatus === "Disabled" ? "Disabled" : "Active"
              }
            />
          </AppCard>
          <AppCard title="Account summary">
            <AppFinancialSummary
              rows={[
                { label: "Credit limit", value: customer.creditLimit },
                {
                  label: "Outstanding balance",
                  value: customerBalance(state, customer.id),
                  emphasis: true,
                },
              ]}
            />
          </AppCard>
        </div>
        <AppCard title="Loans">
          <AppDataTable
            data={loans}
            columns={[
              { key: "id", label: "Reference" },
              { key: "type", label: "Type" },
              {
                key: "principal",
                label: "Principal",
                numeric: true,
                render: (l) => <AppFinancialAmount value={l.principal} />,
              },
            ]}
            onView={(l) => window.location.assign(`/loans/details?id=${l.id}`)}
          />
        </AppCard>
      </>
    );
  }
  return (
    <>
      <AppPageHeader
        title="Customers"
        description="Saved customer records from Supabase."
        actions={
          state.isStaff && (
            <LiveLink href="/customers/enrollment">Create customer</LiveLink>
          )
        }
      />
      <AppCard>
        <AppDataTable
          data={state.customers}
          searchLabel="Search customers"
          columns={[
            { key: "name", label: "Customer" },
            { key: "mobile", label: "Mobile" },
            { key: "email", label: "Email" },
            {
              key: "creditLimit",
              label: "Credit limit",
              numeric: true,
              render: (c) => <AppFinancialAmount value={c.creditLimit} />,
            },
            { key: "accountStatus", label: "Status" },
          ]}
          onView={(c) =>
            window.location.assign(`/customers/profile?id=${c.id}`)
          }
        />
      </AppCard>
    </>
  );
}
function CustomerEditor({ customer }: { customer?: LiveCustomer }) {
  const { save, busy, error } = useLendingAction();
  const [firstName, setFirst] = React.useState(customer?.firstName ?? ""),
    [lastName, setLast] = React.useState(customer?.lastName ?? ""),
    [email, setEmail] = React.useState(customer?.email ?? ""),
    [mobile, setMobile] = React.useState(customer?.mobile ?? ""),
    [address, setAddress] = React.useState(customer?.address ?? ""),
    [credit, setCredit] = React.useState<number | null>(
      customer?.creditLimit ?? 0,
    ),
    [initialPassword, setInitialPassword] = React.useState(""),
    [status, setStatus] = React.useState(customer?.accountStatus ?? "Active");
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (credit === null) return;
    await save(
      customer ? "customer.save" : "customer.enroll",
      {
        ...(customer
          ? {
              id: customer.id,
              version: customer.version,
              authUserId: customer.authUserId,
            }
          : { initialPassword }),
        firstName,
        lastName,
        email,
        mobile,
        address,
        creditLimit: credit,
        accountStatus: status,
      },
      "/customers/profile",
    );
  }
  return (
    <>
      <AppPageHeader
        title={customer ? "Edit Customer" : "Customer Enrollment"}
        description={
          customer
            ? "Update the customer's saved details."
            : "Create a customer record and their portal login together."
        }
        actions={
          <LiveLink href="/customers" variant="outline">
            Back to customers
          </LiveLink>
        }
      />
      <ActionError message={error} />
      <form onSubmit={submit}>
        <AppCard title="Customer information">
          <div className="form-grid">
            <AppInput
              label="First name"
              value={firstName}
              onChange={(e) => setFirst(e.target.value)}
              required
              maxLength={100}
              disabled={busy}
            />
            <AppInput
              label="Last name"
              value={lastName}
              onChange={(e) => setLast(e.target.value)}
              required
              maxLength={100}
              disabled={busy}
            />
            <AppInput
              label="Email address"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              maxLength={254}
              disabled={busy}
              required={!customer}
              readOnly={Boolean(customer?.authUserId)}
              description={
                customer?.authUserId
                  ? "This is the customer's portal sign-in email."
                  : undefined
              }
            />
            <AppInput
              label="Mobile number"
              value={mobile}
              onChange={(e) => setMobile(e.target.value)}
              maxLength={40}
              disabled={busy}
            />
            <AppCurrencyInput
              label="Credit limit (PHP)"
              valueMinor={credit}
              onValueChange={setCredit}
              maxMinor={1000000000000}
              disabled={busy}
            />
            <AppSelect
              label="Account status"
              value={status}
              onValueChange={(e) => setStatus(e)}
              options={["Active", "Disabled"].map((value) => ({
                value,
                label: value,
              }))}
              disabled={busy}
            />
            <div className="full-span">
              <AppTextArea
                label="Address"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                maxLength={1000}
                disabled={busy}
              />
            </div>
          </div>
        </AppCard>
        <AppCard
          title="Customer portal access"
          description={
            customer
              ? "Portal access is linked to this customer's existing account."
              : "The customer's email and initial password will be used to create their login. Share the initial password with the customer securely."
          }
        >
          {customer ? (
            <p>
              {customer.authUserId
                ? "Portal login is linked."
                : "No portal login is linked. Contact the administrator to link an existing account."}
            </p>
          ) : (
            <AppPasswordInput
              label="Initial password"
              value={initialPassword}
              onChange={(e) => setInitialPassword(e.target.value)}
              autoComplete="new-password"
              minLength={6}
              maxLength={128}
              required
              description="Use 6–128 characters. The password is stored only by the authentication service."
              disabled={busy}
            />
          )}
        </AppCard>
        <div className="form-actions">
          <LiveLink href="/customers" variant="outline">
            Cancel
          </LiveLink>
          <AppButton type="submit" loading={busy} disabled={credit === null}>
            Save customer
          </AppButton>
        </div>
      </form>
    </>
  );
}
