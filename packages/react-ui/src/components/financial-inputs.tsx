"use client";
import * as React from "react";
import { AppInput } from "./base";

/** Parses decimal display text without binary floating-point arithmetic. */
export function parseCentavos(value: string): number | null {
  const normalized = value
    .trim()
    .replace(/^PHP\s*/i, "")
    .replaceAll("₱", "")
    .replaceAll(",", "")
    .trim();
  if (!/^\d+(?:\.\d{0,2})?$/.test(normalized)) return null;
  const [whole, fraction = ""] = normalized.split(".");
  const amount = BigInt(whole) * 100n + BigInt(fraction.padEnd(2, "0"));
  return amount <= BigInt(Number.MAX_SAFE_INTEGER) ? Number(amount) : null;
}
type CurrencyProps = Omit<
  React.ComponentProps<typeof AppInput>,
  "value" | "defaultValue" | "onChange" | "type"
> & {
  valueMinor: number | null;
  onValueChange: (value: number | null) => void;
  minMinor?: number;
  maxMinor?: number;
};
export function AppCurrencyInput({
  valueMinor,
  onValueChange,
  minMinor = 0,
  maxMinor = Number.MAX_SAFE_INTEGER,
  error,
  ...props
}: CurrencyProps) {
  const format = (value: number | null) =>
    value === null
      ? ""
      : new Intl.NumberFormat("en-PH", {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        }).format(value / 100);
  const [text, setText] = React.useState(format(valueMinor)),
    [focused, setFocused] = React.useState(false),
    [localError, setLocalError] = React.useState("");
  React.useEffect(() => {
    if (!focused && !localError) setText(format(valueMinor));
  }, [valueMinor, focused, localError]);
  return (
    <div className="currency-field">
      <AppInput
        {...props}
        type="text"
        inputMode="decimal"
        value={text}
        error={error ?? (localError || undefined)}
        onFocus={() => {
          setFocused(true);
          if (!props.readOnly) setText(text.replaceAll(",", ""));
        }}
        onBlur={() => {
          setFocused(false);
          if (!localError) setText(format(valueMinor));
        }}
        onChange={(event) => {
          const raw = event.target.value;
          setText(raw);
          if (raw === "") {
            setLocalError("");
            onValueChange(null);
            return;
          }
          const parsed = parseCentavos(raw);
          if (parsed === null || parsed < minMinor || parsed > maxMinor) {
            setLocalError(
              "Enter an amount in range with up to two decimal places.",
            );
            onValueChange(null);
          } else {
            setLocalError("");
            onValueChange(parsed);
          }
        }}
      />
      <span className="currency-prefix" aria-hidden>
        ₱
      </span>
    </div>
  );
}
export const AppEmailInput = (
  props: Omit<React.ComponentProps<typeof AppInput>, "type">,
) => (
  <AppInput {...props} type="email" inputMode="email" autoComplete="email" />
);
export const AppPhoneInput = (
  props: Omit<React.ComponentProps<typeof AppInput>, "type">,
) => <AppInput {...props} type="tel" inputMode="tel" autoComplete="tel" />;
export const AppNumberInput = (
  props: Omit<React.ComponentProps<typeof AppInput>, "type">,
) => <AppInput {...props} type="number" />;
export function AppPercentageInput({
  ratePeriod,
  ...props
}: Omit<React.ComponentProps<typeof AppInput>, "type" | "description"> & {
  ratePeriod: string;
}) {
  return (
    <AppInput
      {...props}
      type="number"
      step=".01"
      min="0"
      description={`Percent ${ratePeriod}`}
    />
  );
}
