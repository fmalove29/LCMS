"use client";
import type { ReactNode } from "react";
import {
  AppButton,
  AppCard,
  AppFinancialAmount,
  AppFinancialSummary,
  AppStatePanel,
} from "../components/base";
import { AppIcons, type AppIconName } from "../icons";
import { Progress } from "../primitives/progress";
export type CardState = "ready" | "loading" | "empty" | "disabled";
type RecordCardProps = {
  title: string;
  description?: string;
  status?: ReactNode;
  children: ReactNode;
  state?: CardState;
  compact?: boolean;
  highlighted?: boolean;
};
export function AppRecordCard({
  title,
  description,
  status,
  children,
  state = "ready",
  compact = false,
  highlighted = false,
}: RecordCardProps) {
  return (
    <AppCard
      title={title}
      description={description}
      action={status}
      aria-disabled={state === "disabled" || undefined}
      className={`${compact ? "record-card-compact" : ""} ${highlighted ? "record-card-highlighted" : ""}`}
    >
      {state === "loading" ? (
        <AppStatePanel
          kind="loading"
          title="Loading demonstration record"
          description="Preparing this card."
        />
      ) : state === "empty" ? (
        <AppStatePanel
          title="No record yet"
          description="A demonstration record will appear here."
        />
      ) : (
        children
      )}
    </AppCard>
  );
}
export function AppLoanCard({
  reference,
  title,
  status,
  totalPayable,
  remaining,
  nextDue,
  onView,
  state = "ready",
}: {
  reference: string;
  title: string;
  status: ReactNode;
  totalPayable: number;
  remaining: number;
  nextDue?: string;
  onView?: () => void;
  state?: CardState;
}) {
  const progress = totalPayable
    ? Math.max(
        0,
        Math.min(
          100,
          Math.round(((totalPayable - remaining) / totalPayable) * 100),
        ),
      )
    : 0;
  return (
    <AppRecordCard
      title={title}
      description={reference}
      status={status}
      state={state}
    >
      <AppFinancialSummary
        rows={[
          { label: "Total payable", value: totalPayable },
          { label: "Remaining balance", value: remaining, emphasis: true },
        ]}
      />
      <Progress value={progress} aria-label={`${progress}% repaid`} />
      <p className="small muted mt-2">
        {progress}% repaid{nextDue ? ` · Next due ${nextDue}` : ""}
      </p>
      {onView && (
        <div className="mt-4">
          <AppButton
            variant="outline"
            fullWidth
            disabled={state === "disabled"}
            onClick={onView}
            trailingIcon="ArrowUpRight"
          >
            View loan details
          </AppButton>
        </div>
      )}
    </AppRecordCard>
  );
}
export function AppCustomerCard({
  name,
  reference,
  status,
  balance,
  creditLimit,
  onView,
}: {
  name: string;
  reference: string;
  status: ReactNode;
  balance: number;
  creditLimit: number;
  onView?: () => void;
}) {
  return (
    <AppRecordCard title={name} description={reference} status={status}>
      <AppFinancialSummary
        rows={[
          { label: "Credit limit", value: creditLimit },
          { label: "Outstanding balance", value: balance },
        ]}
      />
      {onView && (
        <AppButton variant="outline" fullWidth onClick={onView}>
          View customer
        </AppButton>
      )}
    </AppRecordCard>
  );
}
export function AppPaymentCard({
  reference,
  date,
  method,
  amount,
  status,
  onView,
}: {
  reference: string;
  date: string;
  method: string;
  amount: number;
  status: ReactNode;
  onView?: () => void;
}) {
  return (
    <AppRecordCard
      title={reference}
      description={`${date} · ${method}`}
      status={status}
    >
      <AppFinancialAmount value={amount} large />
      {onView && (
        <div className="mt-4">
          <AppButton variant="outline" onClick={onView} leadingIcon="Receipt">
            View receipt
          </AppButton>
        </div>
      )}
    </AppRecordCard>
  );
}
export function AppProductCard({
  name,
  code,
  brand,
  category,
  price,
  availability,
  icon = "Package",
  onEdit,
}: {
  name: string;
  code: string;
  brand: string;
  category: string;
  price: number;
  availability: string;
  icon?: AppIconName;
  onEdit?: () => void;
}) {
  const Icon = AppIcons[icon];
  return (
    <AppCard className="product-card">
      <div
        className="product-illustration"
        role="img"
        aria-label={`Generic illustration for ${name}`}
      >
        <Icon />
      </div>
      <p>
        {brand} · {code}
      </p>
      <h2>{name}</h2>
      <p>{category}</p>
      <div className="product-card-footer">
        <AppFinancialAmount value={price} />
        <span
          className={`status-badge ${availability === "Available" ? "status-success" : "status-warning"} status-soft`}
        >
          {availability}
        </span>
      </div>
      {onEdit && (
        <div className="form-actions">
          <AppButton
            variant="outline"
            size="small"
            leadingIcon="Pencil"
            onClick={onEdit}
          >
            Edit product
          </AppButton>
        </div>
      )}
    </AppCard>
  );
}
export function AppBalanceCard({
  balance,
  paid,
  activeLoans,
  masked = false,
  onToggleMask,
}: {
  balance: number;
  paid: number;
  activeLoans: number;
  masked?: boolean;
  onToggleMask?: () => void;
}) {
  return (
    <AppCard
      title="Outstanding balance"
      action={
        onToggleMask && (
          <AppButton
            variant="ghost"
            size="small"
            leadingIcon={masked ? "Eye" : "EyeOff"}
            aria-label={masked ? "Show balances" : "Hide balances"}
            onClick={onToggleMask}
          >
            {masked ? "Show" : "Hide"}
          </AppButton>
        )
      }
    >
      <AppFinancialAmount value={balance} large masked={masked} />
      <div className="detail-grid mt-4">
        <div>
          <dt>Total paid</dt>
          <dd>
            <AppFinancialAmount value={paid} masked={masked} />
          </dd>
        </div>
        <div>
          <dt>Active loans</dt>
          <dd>{activeLoans}</dd>
        </div>
      </div>
    </AppCard>
  );
}
export function AppProgressCard({
  title,
  value,
  total,
  label,
}: {
  title: string;
  value: number;
  total: number;
  label: string;
}) {
  const percentage = total
    ? Math.max(0, Math.min(100, (value / total) * 100))
    : 0;
  return (
    <AppCard title={title} description={label}>
      <p className="kpi-value">{Math.round(percentage)}%</p>
      <Progress
        value={percentage}
        aria-label={`${label}: ${Math.round(percentage)} percent`}
      />
    </AppCard>
  );
}
export function AppNotificationCard({
  title,
  message,
  date,
  unread,
  onRead,
}: {
  title: string;
  message: string;
  date: string;
  unread: boolean;
  onRead?: () => void;
}) {
  return (
    <AppCard
      title={title}
      description={date}
      action={
        unread ? (
          <span className="status-badge status-information status-soft">
            Unread
          </span>
        ) : undefined
      }
    >
      <p>{message}</p>
      {onRead && (
        <AppButton variant="link" size="small" onClick={onRead}>
          {unread ? "Mark as read" : "Read"}
        </AppButton>
      )}
    </AppCard>
  );
}
