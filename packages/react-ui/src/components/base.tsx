"use client";
import * as React from "react";
import { Button } from "../primitives/button";
import { Input } from "../primitives/input";
import { Textarea } from "../primitives/textarea";
import { Label } from "../primitives/label";
import { Card } from "../primitives/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../primitives/select";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
  DialogHeader,
  DialogFooter,
} from "../primitives/dialog";
import { Tooltip, TooltipTrigger, TooltipContent } from "../primitives/tooltip";
import { cn } from "../utils";
import { AppIcons, type AppIconName } from "../icons";
import registry from "../../../design-tokens/tokens/status.json";

export type ButtonVariant =
  "primary" | "secondary" | "outline" | "ghost" | "destructive" | "link";
export type ButtonSize = "small" | "medium" | "large" | "icon";
export type AppButtonProps = Omit<
  React.ComponentProps<typeof Button>,
  "variant" | "size"
> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  fullWidth?: boolean;
  leadingIcon?: AppIconName;
  trailingIcon?: AppIconName;
};
export function AppButton({
  variant = "primary",
  size = "medium",
  loading = false,
  disabled,
  fullWidth,
  leadingIcon,
  trailingIcon,
  className,
  children,
  type = "button",
  asChild = false,
  ...props
}: AppButtonProps) {
  const Leading = leadingIcon ? AppIcons[leadingIcon] : null,
    Trailing = trailingIcon ? AppIcons[trailingIcon] : null;
  return (
    <Button
      type={type}
      asChild={asChild}
      variant={variant === "primary" ? "default" : variant}
      size={
        size === "small"
          ? "sm"
          : size === "large"
            ? "lg"
            : size === "icon"
              ? "icon"
              : "default"
      }
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(
        "app-button",
        `app-button-${size}`,
        fullWidth && "w-full",
        variant === "destructive" &&
          "text-destructive-foreground dark:bg-destructive",
        className,
      )}
      {...props}
    >
      {asChild ? (
        children
      ) : (
        <>
          {loading ? (
            <AppIcons.LoaderCircle aria-hidden className="animate-spin" />
          ) : (
            Leading && <Leading aria-hidden />
          )}
          {children}
          {Trailing && <Trailing aria-hidden />}
        </>
      )}
    </Button>
  );
}
export function AppIconButton({
  label,
  icon,
  ...props
}: Omit<AppButtonProps, "children" | "leadingIcon" | "size"> & {
  label: string;
  icon: AppIconName;
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <AppButton
          size="icon"
          variant="ghost"
          aria-label={label}
          leadingIcon={icon}
          {...props}
        />
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}
type FieldMeta = {
  label: string;
  description?: string;
  error?: string;
  required?: boolean;
};
export function AppInput({
  label,
  description,
  error,
  id,
  required,
  className,
  ...props
}: React.ComponentProps<"input"> & FieldMeta) {
  const generated = React.useId(),
    fieldId = id ?? generated;
  return (
    <div className={cn("app-field", className)}>
      <Label htmlFor={fieldId}>
        {label}
        {required && <span aria-hidden> *</span>}
      </Label>
      <Input
        id={fieldId}
        required={required}
        aria-invalid={Boolean(error)}
        aria-describedby={
          error
            ? `${fieldId}-error`
            : description
              ? `${fieldId}-help`
              : undefined
        }
        {...props}
      />
      {description && !error && (
        <p id={`${fieldId}-help`} className="field-help">
          {description}
        </p>
      )}
      {error && (
        <p id={`${fieldId}-error`} className="field-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
export function AppTextArea({
  label,
  description,
  error,
  id,
  required,
  ...props
}: React.ComponentProps<"textarea"> & FieldMeta) {
  const generated = React.useId(),
    fieldId = id ?? generated;
  return (
    <div className="app-field">
      <Label htmlFor={fieldId}>
        {label}
        {required && " *"}
      </Label>
      <Textarea
        id={fieldId}
        required={required}
        aria-invalid={Boolean(error)}
        aria-describedby={
          error
            ? `${fieldId}-error`
            : description
              ? `${fieldId}-help`
              : undefined
        }
        {...props}
      />
      {description && !error && (
        <p id={`${fieldId}-help`} className="field-help">
          {description}
        </p>
      )}
      {error && (
        <p id={`${fieldId}-error`} className="field-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
export type AppSelectProps = Omit<
  React.ComponentProps<typeof Select>,
  "children"
> &
  Pick<
    React.ComponentProps<typeof SelectTrigger>,
    "id" | "ref" | "onBlur" | "onFocus" | "className" | "autoFocus" | "size"
  > &
  FieldMeta & {
    placeholder?: string;
    options: { value: string; label: string; disabled?: boolean }[];
  };

export function AppSelect({
  label,
  options,
  error,
  id,
  description,
  required,
  placeholder,
  defaultValue,
  className,
  ref,
  onBlur,
  onFocus,
  autoFocus,
  size,
  ...props
}: AppSelectProps) {
  const generated = React.useId(),
    fieldId = id ?? generated;
  return (
    <div className="app-field" data-invalid={Boolean(error) || undefined}>
      <Label htmlFor={fieldId}>
        {label}
        {required && " *"}
      </Label>
      <Select
        required={required}
        defaultValue={defaultValue ?? (placeholder ? "" : options[0]?.value)}
        {...props}
      >
        <SelectTrigger
          ref={ref}
          id={fieldId}
          className={cn("app-select", className)}
          size={size}
          onBlur={onBlur}
          onFocus={onFocus}
          autoFocus={autoFocus}
          aria-invalid={Boolean(error)}
          aria-describedby={
            error
              ? `${fieldId}-error`
              : description
                ? `${fieldId}-help`
                : undefined
          }
        >
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent
          position="popper"
          align="start"
          className="max-w-[calc(100vw-2rem)]"
        >
          {options.map((option) => (
            <SelectItem
              key={option.value}
              value={option.value}
              disabled={option.disabled}
              className="whitespace-normal break-words"
            >
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {description && !error && (
        <p id={`${fieldId}-help`} className="field-help">
          {description}
        </p>
      )}
      {error && (
        <p id={`${fieldId}-error`} className="field-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
export function AppPasswordInput(props: React.ComponentProps<typeof AppInput>) {
  const [visible, setVisible] = React.useState(false);
  return (
    <div className="password-field">
      <AppInput {...props} type={visible ? "text" : "password"} />
      <AppIconButton
        className="password-toggle"
        icon={visible ? "EyeOff" : "Eye"}
        label={visible ? "Hide password" : "Show password"}
        onClick={() => setVisible(!visible)}
      />
    </div>
  );
}
export function AppCard({
  title,
  description,
  action,
  children,
  className,
  ...props
}: React.ComponentProps<typeof Card> & {
  title?: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <Card className={cn("app-card", className)} {...props}>
      {title && (
        <div className="card-heading">
          <div>
            <h2>{title}</h2>
            {description && <p>{description}</p>}
          </div>
          {action}
        </div>
      )}
      {children}
    </Card>
  );
}
export function AppPageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: React.ReactNode;
}) {
  return (
    <header className="page-header">
      <div>
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      <div className="page-actions">{actions}</div>
    </header>
  );
}
export type StatusNamespace = keyof typeof registry;
export function AppStatusBadge<N extends StatusNamespace>({
  namespace,
  code,
  variant = "soft",
  withIcon = true,
}: {
  namespace: N;
  code: keyof (typeof registry)[NoInfer<N>];
  variant?: "soft" | "outline" | "solid";
  withIcon?: boolean;
}) {
  const entry = (
    registry[namespace] as Record<
      string,
      { label: string; tone: string; icon: string; accessibleLabel: string }
    >
  )[String(code)];
  if (!entry) throw Error(`Invalid ${namespace} status: ${String(code)}`);
  const Icon = AppIcons[entry.icon as AppIconName];
  return (
    <span
      className={cn(
        "status-badge",
        `status-${entry.tone}`,
        `status-${variant}`,
      )}
      aria-label={entry.accessibleLabel}
    >
      {withIcon && <Icon aria-hidden />}
      {entry.label}
    </span>
  );
}
export function AppFinancialAmount({
  value,
  masked = false,
  large = false,
  className,
}: {
  value: number;
  masked?: boolean;
  large?: boolean;
  className?: string;
}) {
  return (
    <span className={cn("financial", large && "financial-large", className)}>
      {masked
        ? "₱ ••••••"
        : new Intl.NumberFormat("en-PH", {
            style: "currency",
            currency: "PHP",
          }).format(value / 100)}
    </span>
  );
}
export function AppKpiCard({
  title,
  value,
  icon,
  description,
  attention = false,
}: {
  title: string;
  value: React.ReactNode;
  icon: AppIconName;
  description: string;
  attention?: boolean;
}) {
  const Icon = AppIcons[icon];
  return (
    <AppCard className={cn("kpi-card", attention && "kpi-attention")}>
      <div className="kpi-label">
        <span>{title}</span>
        <Icon aria-hidden />
      </div>
      <div className="kpi-value">{value}</div>
      <p className="kpi-description">{description}</p>
    </AppCard>
  );
}
export function AppDialog({
  open,
  onOpenChange,
  title,
  description,
  children,
  footer,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  children?: React.ReactNode;
  footer?: React.ReactNode;
}) {
  const previousFocus = React.useRef<HTMLElement | null>(null);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="app-dialog"
        onOpenAutoFocus={() => {
          previousFocus.current = document.activeElement as HTMLElement;
        }}
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          if (previousFocus.current?.isConnected) previousFocus.current.focus();
        }}
      >
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        {children}
        {footer && <DialogFooter>{footer}</DialogFooter>}
      </DialogContent>
    </Dialog>
  );
}
export function AppStatePanel({
  title,
  description,
  kind = "empty",
  onRetry,
}: {
  title: string;
  description: string;
  kind?: "empty" | "error" | "loading" | "offline" | "success" | "permission";
  onRetry?: () => void;
}) {
  const Icon =
    AppIcons[
      kind === "error"
        ? "CircleAlert"
        : kind === "success"
          ? "CircleCheck"
          : kind === "permission"
            ? "ShieldCheck"
            : kind === "loading"
              ? "LoaderCircle"
              : "File"
    ];
  return (
    <div className="state-panel" role={kind === "error" ? "alert" : "status"}>
      <Icon aria-hidden className={kind === "loading" ? "animate-spin" : ""} />
      <h3>{title}</h3>
      <p>{description}</p>
      {onRetry && (
        <AppButton variant="outline" leadingIcon="RefreshCw" onClick={onRetry}>
          Try again
        </AppButton>
      )}
    </div>
  );
}
export function AppFinancialSummary({
  rows,
}: {
  rows: { label: string; value: number; emphasis?: boolean }[];
}) {
  return (
    <dl className="financial-summary">
      {rows.map((row) => (
        <div key={row.label} className={row.emphasis ? "summary-total" : ""}>
          <dt>{row.label}</dt>
          <dd>
            <AppFinancialAmount value={row.value} />
          </dd>
        </div>
      ))}
    </dl>
  );
}
export function AppApprovalTimeline({
  events,
}: {
  events: { action: string; actor: string; date: string; remarks: string }[];
}) {
  return (
    <ol className="timeline">
      {events.map((event, i) => (
        <li key={`${event.action}-${i}`}>
          <span className="timeline-dot">
            <AppIcons.Check aria-hidden />
          </span>
          <div>
            <strong>{event.action}</strong>
            <p>
              {event.actor} ·{" "}
              {new Intl.DateTimeFormat("en-PH", {
                day: "numeric",
                month: "short",
                hour: "numeric",
                minute: "2-digit",
                timeZone: "Asia/Manila",
              }).format(new Date(event.date))}
            </p>
            {event.remarks && <p>{event.remarks}</p>}
          </div>
        </li>
      ))}
    </ol>
  );
}
