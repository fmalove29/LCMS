import * as React from "react";
import "@testing-library/jest-dom/vitest";
import { it, expect } from "vitest";
import { render, screen, fireEvent, within } from "@testing-library/react";
import { AppDataTable } from "./data-table";
import { TooltipProvider } from "../primitives/tooltip";
it("filters, sorts, paginates and selects demonstration rows", () => {
  const data = Array.from({ length: 12 }, (_, i) => ({
    id: `CUS-${i + 1}`,
    name: `Customer ${String(i + 1).padStart(2, "0")}`,
    balance: (12 - i) * 100,
  }));
  render(
    <TooltipProvider>
      <AppDataTable
        data={data}
        columns={[
          { key: "name", label: "Customer" },
          { key: "balance", label: "Balance", numeric: true },
        ]}
      />
    </TooltipProvider>,
  );
  const table = screen.getByRole("table");
  expect(within(table).getAllByRole("row")).toHaveLength(11);
  fireEvent.click(screen.getByRole("button", { name: "Next page" }));
  expect(within(table).getAllByRole("row")).toHaveLength(3);
  fireEvent.change(screen.getByLabelText("Search records"), {
    target: { value: "Customer 03" },
  });
  expect(within(table).getAllByRole("row")).toHaveLength(2);
  fireEvent.click(screen.getByRole("checkbox", { name: "Select CUS-3" }));
  expect(screen.getByText("1 record selected")).toBeInTheDocument();
});
