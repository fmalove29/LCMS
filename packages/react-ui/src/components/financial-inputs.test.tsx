import * as React from "react";
import "@testing-library/jest-dom/vitest";
import { it, expect } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { AppCurrencyInput, parseCentavos } from "./financial-inputs";
it("parses pasted peso values exactly and rejects ambiguous decimals", () => {
  expect(parseCentavos("₱12,500.10")).toBe(1250010);
  expect(parseCentavos("PHP 0.01")).toBe(1);
  expect(parseCentavos("1.234")).toBeNull();
  expect(parseCentavos("-1")).toBeNull();
});
it("keeps an editable decimal string and formats on blur", () => {
  function Field() {
    const [value, setValue] = React.useState<number | null>(1250000);
    return (
      <AppCurrencyInput
        label="Payment amount"
        valueMinor={value}
        onValueChange={setValue}
      />
    );
  }
  render(<Field />);
  const input = screen.getByLabelText("Payment amount");
  fireEvent.focus(input);
  fireEvent.change(input, { target: { value: "100.25" } });
  fireEvent.blur(input);
  expect(input).toHaveValue("100.25");
});
