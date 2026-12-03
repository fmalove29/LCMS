"use client";
import * as React from "react";
import Link from "../layout/route-link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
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
  AppApprovalTimeline,
  AppStatusBadge,
  AppDialog,
  AppStatePanel,
  AppFileUpload,
  type AppColumn,
} from "@lendflow/react-ui";
import {
  totalPayable,
  loanBalance,
  customerBalance,
  shortDate,
  previewLoan,
  merchandiseSubtotal,
  createLoan,
  updateOpenLoan,
  submitLoan,
  decideLoan,
  releaseLoan,
  installmentPaid,
  type Loan,
} from "@lendflow/demo-data";
import { useDemo } from "../demo/provider";
import { DemoBanner, RouteButton, PersonCell, useDemoAction } from "./common";

export function LoanListPage({ filter = "all" }: { filter?: string }) {
  const { state } = useDemo(),
    router = useRouter(),
    title =
      (
        {
          review: "For Review",
          approved: "Approved Applications",
          active: "Active Loans",
          completed: "Completed Loans",
        } as Record<string, string>
      )[filter] ?? "Loan Applications";
  const data = state.loans
    .filter((l) =>
      filter === "review"
        ? l.approvalStatus === "ForReview"
        : filter === "approved"
          ? l.approvalStatus === "Approved" && !l.loanStatus
          : filter === "active"
            ? l.loanStatus === "Active"
            : filter === "completed"
              ? l.loanStatus === "Completed"
              : true,
    )
    .map((l) => ({
      ...l,
      name: state.customers.find((c) => c.id === l.customerId)!.name,
      total: totalPayable(l),
      balance: loanBalance(state, l),
    }));
  return (
    <>
      <AppPageHeader
        eyebrow="Loans / Applications"
        title={title}
        description="Manage the demonstration journey from application to repayment."
        actions={
          <RouteButton href="/loans/application" icon="Plus">
            Create application
          </RouteButton>
        }
      />
      <AppCard>
        <AppDataTable
          data={data}
          filterKey="approvalStatus"
          filterOptions={[
            "Open",
            "ForReview",
            "Approved",
            "Rejected",
            "Cancelled",
          ]}
          searchLabel="Search loan applications"
          onView={(l) =>
            router.push(
              `/loans/${l.approvalStatus === "ForReview" ? "approval" : "application"}?id=${l.id}`,
            )
          }
          columns={[
            {
              key: "id",
              label: "Transaction number",
              render: (l) => (
                <Link
                  className="record-link"
                  href={`/loans/application?id=${l.id}`}
                >
                  {l.id}
                </Link>
              ),
            },
            {
              key: "createdAt",
              label: "Application date",
              render: (l) => shortDate(l.createdAt),
            },
            {
              key: "name",
              label: "Customer",
              render: (l) => <PersonCell name={l.name} id={l.customerId} />,
            },
            { key: "type", label: "Loan type" },
            {
              key: "principal",
              label: "Principal",
              numeric: true,
              render: (l) => <AppFinancialAmount value={l.principal} />,
            },
            {
              key: filter === "active" ? "balance" : "total",
              label: filter === "active" ? "Outstanding" : "Total payable",
              numeric: true,
              render: (l) => (
                <AppFinancialAmount
                  value={filter === "active" ? l.balance : l.total}
                />
              ),
            },
            {
              key: "approvalStatus",
              label: "Approval status",
              render: (l) => (
                <AppStatusBadge namespace="approval" code={l.approvalStatus} />
              ),
            },
          ]}
        />
      </AppCard>
    </>
  );
}

const loanSchema = z.object({
  principal: z.number().positive("Principal amount must be greater than zero."),
  installments: z.number().int().min(1).max(24),
  firstDueDate: z.string().min(1, "First due date is required."),
  remarks: z.string(),
});
type LoanValues = z.infer<typeof loanSchema>;
export function LoanFormPage() {
  const { state } = useDemo(),
    query = useSearchParams(),
    router = useRouter(),
    existing = state.loans.find((l) => l.id === query.get("id")),
    { run, busy } = useDemoAction(),
    [customerId, setCustomerId] = React.useState(
      existing?.customerId ?? query.get("customer") ?? "",
    ),
    [type, setType] = React.useState<"Cash" | "Item">(
      existing?.type === "Item" ? "Item" : "Cash",
    ),
    [cart, setCart] = React.useState<{ productId: string; quantity: number }[]>(
      existing?.items.map((i) => ({
        productId: i.productId,
        quantity: i.quantity,
      })) ?? [],
    ),
    [product, setProduct] = React.useState(""),
    [localError, setLocalError] = React.useState("");
  const readOnly = Boolean(existing && existing.approvalStatus !== "Open"),
    customer = state.customers.find((c) => c.id === customerId),
    {
      register,
      watch,
      handleSubmit,
      setValue,
      formState: { errors },
    } = useForm<LoanValues>({
      resolver: zodResolver(loanSchema),
      defaultValues: {
        principal: (existing?.principal ?? 1250000) / 100,
        installments: existing?.schedule.length ?? 4,
        firstDueDate: existing?.schedule[0].dueDate ?? "2026-11-30",
        remarks: existing?.remarks ?? "",
      },
    });
  const values = watch(),
    principal =
      type === "Item" && !readOnly
        ? merchandiseSubtotal(state, cart)
        : Math.round((values.principal || 0) * 100);
  React.useEffect(() => {
    if (type === "Item" && !readOnly)
      setValue("principal", merchandiseSubtotal(state, cart) / 100);
  }, [type, cart, readOnly, setValue, state]);
  const input = {
    customerId,
    type,
    principal,
    installments: values.installments || 4,
    firstDueDate: values.firstDueDate,
    remarks: values.remarks,
    items: cart.map((item) => ({
      ...item,
      unitPrice: state.products.find((p) => p.id === item.productId)!.price,
    })),
  };
  let quote: Loan | null = existing ?? null;
  try {
    if (!readOnly && customerId && principal > 0)
      quote = previewLoan(state, input);
  } catch {
    quote = null;
  }
  async function save(submit = false) {
    setLocalError("");
    if (!customerId) {
      setLocalError("Please select a customer.");
      return;
    }
    if (type === "Item" && cart.length === 0) {
      setLocalError(
        "Add at least one product to this demonstration item loan.",
      );
      return;
    }
    const result = await run(
      (draft) => {
        const loan = existing
          ? updateOpenLoan(draft, existing.id, input)
          : createLoan(draft, input);
        if (submit) submitLoan(draft, loan.id);
        return loan;
      },
      submit ? "Demo loan submitted for review." : "Demo application saved.",
    );
    if (result) router.push(`/loans/application?id=${result.id}`);
  }
  return (
    <>
      <AppPageHeader
        eyebrow="Loans / Transaction"
        title={existing ? "Loan Application" : "Create Loan Application"}
        description={
          existing
            ? `${existing.id} · ${readOnly ? "Read-only transaction" : "Open demonstration draft"}`
            : "Prepare a cash or item loan using demonstration assumptions."
        }
        actions={
          <RouteButton href="/loans" variant="outline" icon="ArrowLeft">
            Back to list
          </RouteButton>
        }
      />
      <DemoBanner>
        Demonstration only. The illustrative charge is a flat 3% per whole loan
        term, with no fees. It is not production financial logic.
      </DemoBanner>
      {existing && (
        <div className="transaction-identity">
          <strong>{existing.id}</strong>
          <AppStatusBadge namespace="approval" code={existing.approvalStatus} />
          {existing.loanStatus && (
            <AppStatusBadge namespace="loan" code={existing.loanStatus} />
          )}
        </div>
      )}
      {localError && (
        <p className="form-error-summary" role="alert">
          {localError}
        </p>
      )}
      <form noValidate onSubmit={handleSubmit(() => save(false))}>
        <div className="transaction-grid">
          <div className="form-stack">
            <section className="form-section">
              <h2>Customer information</h2>
              <p>Select an enrolled demonstration customer.</p>
              <AppCombobox
                label="Customer"
                value={customerId}
                onChange={setCustomerId}
                disabled={readOnly}
                options={state.customers.map((c) => ({
                  value: c.id,
                  label: c.name,
                  description: `${c.id} · ${c.creditStatus}`,
                }))}
              />
              {customer && (
                <div className="detail-grid mt-4">
                  <div>
                    <dt>Customer number</dt>
                    <dd>{customer.id}</dd>
                  </div>
                  <div>
                    <dt>Credit limit</dt>
                    <dd>
                      <AppFinancialAmount value={customer.creditLimit} />
                    </dd>
                  </div>
                  <div>
                    <dt>Outstanding balance</dt>
                    <dd>
                      <AppFinancialAmount
                        value={customerBalance(state, customer.id)}
                      />
                    </dd>
                  </div>
                  <div>
                    <dt>Available credit</dt>
                    <dd>
                      <AppFinancialAmount
                        value={Math.max(
                          0,
                          customer.creditLimit -
                            customerBalance(state, customer.id),
                        )}
                      />
                    </dd>
                  </div>
                </div>
              )}
            </section>
            <section className="form-section">
              <h2>Loan information</h2>
              <p>
                Amounts are in PHP; financial summaries use integer centavos.
              </p>
              <div className="form-grid">
                <AppSelect
                  label="Loan type"
                  value={type}
                  onValueChange={(e) => setType(e as "Cash" | "Item")}
                  disabled={readOnly}
                  options={[
                    { value: "Cash", label: "Cash loan" },
                    { value: "Item", label: "Item loan" },
                  ]}
                />
                <AppInput
                  label={
                    type === "Item"
                      ? "Merchandise principal (PHP)"
                      : "Principal amount (PHP)"
                  }
                  type="number"
                  step=".01"
                  required
                  readOnly={readOnly || type === "Item"}
                  {...register("principal", { valueAsNumber: true })}
                  error={errors.principal?.message}
                />
                <AppInput
                  label="Interest method"
                  value="Flat charge (demonstration)"
                  readOnly
                />
                <AppInput
                  label="Interest rate"
                  value="3.00% per whole loan term"
                  readOnly
                />
                <AppInput
                  label="Number of installments"
                  type="number"
                  min="1"
                  max="24"
                  readOnly={readOnly}
                  {...register("installments", { valueAsNumber: true })}
                  error={errors.installments?.message}
                />
                <AppInput
                  label="Payment frequency"
                  value="Every 14 days (demonstration)"
                  readOnly
                />
                <AppInput
                  label="First due date"
                  type="date"
                  required
                  readOnly={readOnly}
                  {...register("firstDueDate")}
                  error={errors.firstDueDate?.message}
                />
              </div>
              <div className="mt-4">
                <AppTextArea
                  label="Application remarks"
                  readOnly={readOnly}
                  {...register("remarks")}
                />
              </div>
            </section>
            {type === "Item" && (
              <section className="form-section">
                <h2>Merchandise items</h2>
                <p>
                  Choose from the fictional Avon and Personal Collection
                  catalog.
                </p>
                {!readOnly && (
                  <div className="form-grid">
                    <AppCombobox
                      label="Product"
                      value={product}
                      onChange={setProduct}
                      options={state.products
                        .filter((p) => p.status !== "Unavailable")
                        .map((p) => ({
                          value: p.id,
                          label: p.name,
                          description: p.brand,
                        }))}
                    />
                    <div className="flex items-end">
                      <AppButton
                        variant="outline"
                        leadingIcon="Plus"
                        disabled={!product}
                        onClick={() => {
                          setCart([
                            ...cart,
                            { productId: product, quantity: 1 },
                          ]);
                          setProduct("");
                        }}
                      >
                        Add item
                      </AppButton>
                    </div>
                  </div>
                )}
                {cart.map((item, index) => {
                  const p = state.products.find(
                    (p) => p.id === item.productId,
                  )!;
                  return (
                    <div
                      className="detail-row"
                      key={`${item.productId}-${index}`}
                    >
                      <div>
                        <strong>{p.name}</strong>
                        <p className="small muted">
                          {p.brand} · {p.id}
                        </p>
                      </div>
                      <AppInput
                        label={`Quantity ${index + 1}`}
                        type="number"
                        min="1"
                        value={item.quantity}
                        readOnly={readOnly}
                        onChange={(e) =>
                          setCart(
                            cart.map((entry, i) =>
                              i === index
                                ? {
                                    ...entry,
                                    quantity: Math.max(
                                      1,
                                      Math.floor(Number(e.target.value) || 1),
                                    ),
                                  }
                                : entry,
                            ),
                          )
                        }
                      />
                      <AppFinancialAmount value={p.price * item.quantity} />
                      {!readOnly && (
                        <AppIconButton
                          label={`Remove ${p.name}`}
                          icon="X"
                          onClick={() =>
                            setCart(cart.filter((_, i) => i !== index))
                          }
                        />
                      )}
                    </div>
                  );
                })}
              </section>
            )}
            {quote && (
              <AppCard
                title="Payment schedule preview"
                description="Installments reconcile exactly to the demonstration total."
              >
                <AppDataTable
                  data={quote.schedule}
                  columns={[
                    { key: "number", label: "Installment", numeric: true },
                    {
                      key: "dueDate",
                      label: "Due date",
                      render: (s) => shortDate(s.dueDate),
                    },
                    {
                      key: "amount",
                      label: "Amount due",
                      numeric: true,
                      render: (s) => <AppFinancialAmount value={s.amount} />,
                    },
                    {
                      key: "paid",
                      label: "Paid",
                      numeric: true,
                      render: (s) => (
                        <AppFinancialAmount
                          value={existing ? installmentPaid(state, s.id) : 0}
                        />
                      ),
                    },
                  ]}
                  searchLabel="Search schedule"
                />
              </AppCard>
            )}
          </div>
          <aside className="transaction-aside">
            <AppCard
              title="Loan summary"
              description={
                type === "Cash"
                  ? "Cash loan · Demonstration"
                  : "Item loan · Demonstration"
              }
            >
              <AppFinancialSummary
                rows={[
                  {
                    label: "Principal amount",
                    value: quote?.principal ?? principal,
                  },
                  {
                    label: "Merchandise amount",
                    value:
                      type === "Item" ? (quote?.principal ?? principal) : 0,
                  },
                  { label: "Discount", value: 0 },
                  { label: "Down payment", value: 0 },
                  {
                    label: "Interest · 3% per term",
                    value: quote?.interest ?? 0,
                  },
                  { label: "Other fees", value: 0 },
                  {
                    label: "Total payable",
                    value: quote ? totalPayable(quote) : 0,
                    emphasis: true,
                  },
                  {
                    label: "First installment",
                    value: quote?.schedule[0]?.amount ?? 0,
                  },
                ]}
              />
            </AppCard>
            {existing && (
              <AppCard title="Approval history">
                <AppApprovalTimeline events={existing.history} />
              </AppCard>
            )}
          </aside>
        </div>
        <div className="form-actions">
          {!readOnly ? (
            <>
              <AppButton variant="outline" type="submit" loading={busy}>
                Save demo draft
              </AppButton>
              <AppButton
                leadingIcon="ClipboardCheck"
                loading={busy}
                onClick={handleSubmit(() => save(true))}
              >
                Submit for review
              </AppButton>
            </>
          ) : (
            <>
              {existing?.approvalStatus === "ForReview" && (
                <RouteButton
                  href={`/loans/approval?id=${existing.id}`}
                  icon="ClipboardCheck"
                >
                  Review application
                </RouteButton>
              )}
              {existing?.approvalStatus === "Approved" &&
                !existing.loanStatus && (
                  <RouteButton
                    href={`/loans/release?id=${existing.id}`}
                    icon="ArrowUpRight"
                  >
                    Release demo loan
                  </RouteButton>
                )}
              {existing?.loanStatus === "Active" && (
                <RouteButton
                  href={`/payments/record?customer=${customerId}`}
                  icon="Wallet"
                >
                  Record demo payment
                </RouteButton>
              )}
            </>
          )}
        </div>
      </form>
    </>
  );
}

export function LoanApprovalPage() {
  const { state } = useDemo(),
    query = useSearchParams(),
    loan =
      state.loans.find((l) => l.id === query.get("id")) ??
      state.loans.find((l) => l.approvalStatus === "ForReview"),
    { run, busy } = useDemoAction(),
    [decision, setDecision] = React.useState<
      "Approved" | "Rejected" | "Open" | null
    >(null),
    [remarks, setRemarks] = React.useState(""),
    [error, setError] = React.useState("");
  if (!loan)
    return (
      <AppStatePanel
        title="No applications awaiting review"
        description="Submit a demonstration loan application to preview this workflow."
      />
    );
  const customer = state.customers.find((c) => c.id === loan.customerId)!;
  async function confirm() {
    if (decision !== "Approved" && !remarks.trim()) {
      setError("Please enter remarks for this decision.");
      return;
    }
    const result = await run(
      (draft) => {
        decideLoan(draft, loan!.id, decision!, remarks);
        return true;
      },
      decision === "Approved"
        ? "Demo application approved."
        : decision === "Rejected"
          ? "Demo application rejected."
          : "Demo application returned for revision.",
    );
    if (result) {
      setDecision(null);
      setRemarks("");
    }
  }
  return (
    <>
      <AppPageHeader
        eyebrow="Loans / Approval"
        title="Application Review"
        description={`${loan.id} · ${shortDate(loan.createdAt)}`}
        actions={
          <RouteButton href="/loans/review" variant="outline" icon="ArrowLeft">
            Back to review queue
          </RouteButton>
        }
      />
      <DemoBanner />
      <div className="transaction-identity">
        <strong>{customer.name}</strong>
        <AppStatusBadge namespace="approval" code={loan.approvalStatus} />
      </div>
      <div className="transaction-grid">
        <div className="form-stack">
          <AppCard title="Customer & credit overview">
            <dl className="detail-grid">
              <div>
                <dt>Customer</dt>
                <dd>
                  {customer.name} · {customer.id}
                </dd>
              </div>
              <div>
                <dt>Credit status</dt>
                <dd>{customer.creditStatus}</dd>
              </div>
              <div>
                <dt>Outstanding obligations</dt>
                <dd>
                  <AppFinancialAmount
                    value={customerBalance(state, customer.id)}
                  />
                </dd>
              </div>
              <div>
                <dt>Requested principal</dt>
                <dd>
                  <AppFinancialAmount value={loan.principal} />
                </dd>
              </div>
              <div>
                <dt>Loan type</dt>
                <dd>{loan.type} loan</dd>
              </div>
              <div>
                <dt>Interest information</dt>
                <dd>3.00% flat per whole loan term · Demo only</dd>
              </div>
            </dl>
          </AppCard>
          <AppCard title="Payment schedule">
            <AppDataTable
              data={loan.schedule}
              columns={[
                { key: "number", label: "Installment" },
                { key: "dueDate", label: "Due date" },
                {
                  key: "amount",
                  label: "Amount",
                  numeric: true,
                  render: (s) => <AppFinancialAmount value={s.amount} />,
                },
              ]}
            />
          </AppCard>
          <AppCard title="Attachments & remarks">
            <p className="small muted">
              No documents are stored. Local file previews can be selected on
              the application form.
            </p>
            <p className="mt-4">{loan.remarks}</p>
          </AppCard>
        </div>
        <aside className="transaction-aside">
          <AppCard title="Financial summary">
            <AppFinancialSummary
              rows={[
                { label: "Principal", value: loan.principal },
                { label: "Interest", value: loan.interest },
                {
                  label: "Total payable",
                  value: totalPayable(loan),
                  emphasis: true,
                },
              ]}
            />
          </AppCard>
          <AppCard title="Approval timeline">
            <AppApprovalTimeline events={loan.history} />
          </AppCard>
        </aside>
      </div>
      <div className="form-actions">
        {loan.approvalStatus === "ForReview" ? (
          <>
            <AppButton
              variant="outline"
              onClick={() => {
                setDecision("Open");
                setError("");
              }}
            >
              Return to open
            </AppButton>
            <AppButton
              variant="destructive"
              onClick={() => {
                setDecision("Rejected");
                setError("");
              }}
            >
              Reject
            </AppButton>
            <AppButton
              leadingIcon="CircleCheck"
              onClick={() => {
                setDecision("Approved");
                setError("");
              }}
            >
              Approve
            </AppButton>
          </>
        ) : loan.approvalStatus === "Approved" ? (
          <RouteButton
            href={`/loans/release?id=${loan.id}`}
            icon="ArrowUpRight"
          >
            Release demo loan
          </RouteButton>
        ) : (
          <RouteButton
            href={`/loans/application?id=${loan.id}`}
            variant="outline"
          >
            View application
          </RouteButton>
        )}
      </div>
      <AppDialog
        open={Boolean(decision)}
        onOpenChange={(open) => {
          if (!open) setDecision(null);
        }}
        title={
          decision === "Approved"
            ? "Approve demo application?"
            : decision === "Rejected"
              ? "Reject demo application?"
              : "Return application for revision?"
        }
        description="This affects synthetic demonstration state only. No real credit decision or disbursement occurs."
        footer={
          <>
            <AppButton variant="outline" onClick={() => setDecision(null)}>
              Cancel
            </AppButton>
            <AppButton
              variant={decision === "Rejected" ? "destructive" : "primary"}
              loading={busy}
              onClick={confirm}
            >
              {decision === "Approved"
                ? "Confirm demo approval"
                : decision === "Rejected"
                  ? "Confirm demo rejection"
                  : "Return for revision"}
            </AppButton>
          </>
        }
      >
        <div className="detail-row">
          <span>
            {loan.id} · {customer.name}
          </span>
          <AppFinancialAmount value={loan.principal} />
        </div>
        <AppTextArea
          label={
            decision === "Rejected"
              ? "Rejection reason"
              : decision === "Open"
                ? "Required revision remarks"
                : "Approval remarks (optional)"
          }
          required={decision !== "Approved"}
          value={remarks}
          onChange={(e) => setRemarks(e.target.value)}
          error={error}
        />
      </AppDialog>
    </>
  );
}

export function LoanReleasePage() {
  const { state } = useDemo(),
    query = useSearchParams(),
    router = useRouter(),
    { run, busy } = useDemoAction(),
    approved = state.loans.filter(
      (l) => l.approvalStatus === "Approved" && !l.loanStatus,
    ),
    [id, setId] = React.useState(query.get("id") ?? approved[0]?.id ?? ""),
    [date, setDate] = React.useState(state.asOf),
    [method, setMethod] = React.useState("Cash"),
    [reference, setReference] = React.useState(""),
    [remarks, setRemarks] = React.useState(""),
    [confirm, setConfirm] = React.useState(false),
    loan = approved.find((l) => l.id === id);
  async function release() {
    const result = await run((draft) => {
      releaseLoan(draft, id, { date, method, reference, remarks });
      return true;
    }, "Demo loan released. An active demonstration account is now available.");
    if (result) {
      setConfirm(false);
      router.push("/loans/active");
    }
  }
  return (
    <>
      <AppPageHeader
        eyebrow="Loans / Disbursement preview"
        title="Loan Release"
        description="Confirm an approved demonstration application and preview its active account."
      />
      <DemoBanner>
        No disbursement is performed. This flow changes demonstration status
        only.
      </DemoBanner>
      {approved.length === 0 ? (
        <AppStatePanel
          title="No approved applications to release"
          description="Approve a demonstration application from the review queue first."
        />
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setConfirm(true);
          }}
        >
          <div className="transaction-grid">
            <section className="form-section">
              <h2>Release information</h2>
              <p>
                All references and proof-of-release files are demonstration
                previews.
              </p>
              <div className="form-grid">
                <AppSelect
                  label="Approved loan reference"
                  value={id}
                  onValueChange={(e) => setId(e)}
                  options={approved.map((l) => ({
                    value: l.id,
                    label: `${l.id} · ${state.customers.find((c) => c.id === l.customerId)!.name}`,
                  }))}
                />
                <AppInput
                  label="Actual release date"
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  required
                />
                <AppSelect
                  label="Release method"
                  value={method}
                  onValueChange={(e) => setMethod(e)}
                  options={[
                    "Cash",
                    "GCash",
                    "Maya",
                    "Bank Transfer",
                    "Merchandise Release",
                  ].map((value) => ({ value, label: value }))}
                />
                <AppInput
                  label="Demonstration reference number"
                  value={reference}
                  onChange={(e) => setReference(e.target.value)}
                  required
                />
                <div className="full-span">
                  <AppFileUpload label="Proof of release preview" />
                </div>
                <div className="full-span">
                  <AppTextArea
                    label="Release remarks"
                    value={remarks}
                    onChange={(e) => setRemarks(e.target.value)}
                  />
                </div>
              </div>
            </section>
            <aside className="transaction-aside">
              {loan && (
                <AppCard title="Approved loan">
                  <AppFinancialSummary
                    rows={[
                      { label: "Approved principal", value: loan.principal },
                      {
                        label: "Total payable",
                        value: totalPayable(loan),
                        emphasis: true,
                      },
                    ]}
                  />
                  {loan.schedule.map((s) => (
                    <div className="detail-row" key={s.id}>
                      <span>{shortDate(s.dueDate)}</span>
                      <AppFinancialAmount value={s.amount} />
                    </div>
                  ))}
                </AppCard>
              )}
            </aside>
          </div>
          <div className="form-actions">
            <RouteButton href="/loans/approved" variant="outline">
              Cancel
            </RouteButton>
            <AppButton
              type="submit"
              leadingIcon="ArrowUpRight"
              disabled={!loan}
            >
              Review demo release
            </AppButton>
          </div>
        </form>
      )}
      <AppDialog
        open={confirm}
        onOpenChange={setConfirm}
        title="Release demonstration loan?"
        description={`${id} will become an active demonstration account. No money or merchandise will move.`}
        footer={
          <>
            <AppButton variant="outline" onClick={() => setConfirm(false)}>
              Cancel
            </AppButton>
            <AppButton loading={busy} onClick={release}>
              Confirm demo release
            </AppButton>
          </>
        }
      />
    </>
  );
}
