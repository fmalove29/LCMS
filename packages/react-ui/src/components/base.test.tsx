import * as React from "react";
import "@testing-library/jest-dom/vitest";
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { AppButton, AppInput, AppDialog, AppStatusBadge } from "./base";

describe("shared component contracts", () => {
  it("composes a navigation element without nested controls or extra slot children", () => {
    render(
      <AppButton asChild>
        <a href="/dashboard">Open workspace</a>
      </AppButton>,
    );
    expect(
      screen.getByRole("link", { name: "Open workspace" }),
    ).toHaveAttribute("href", "/dashboard");
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
  it("prevents repeated actions while loading and keeps an accessible name", () => {
    const click = vi.fn();
    render(
      <AppButton loading onClick={click}>
        Post payment
      </AppButton>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Post payment" }));
    expect(click).not.toHaveBeenCalled();
    expect(screen.getByRole("button")).toHaveAttribute("aria-busy", "true");
  });
  it("links labels and validation messages to inputs", () => {
    render(
      <AppInput
        label="Customer name"
        error="Customer name is required."
        required
      />,
    );
    const field = screen.getByLabelText(/Customer name/);
    expect(field).toHaveAttribute("aria-invalid", "true");
    expect(field).toHaveAccessibleDescription("Customer name is required.");
  });
  it("uses separate namespaces and readable status text", () => {
    render(<AppStatusBadge namespace="approval" code="ForReview" />);
    expect(screen.getByText("For Review")).toHaveAccessibleName(
      "Approval status: For Review",
    );
  });
  it("renders named dialogs and returns close control", () => {
    render(
      <AppDialog
        open
        onOpenChange={() => {}}
        title="Approve demo application"
        description="No funds will move."
      >
        <p>LA-2026-000013</p>
      </AppDialog>,
    );
    expect(
      screen.getByRole("dialog", { name: "Approve demo application" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Close" })).toBeInTheDocument();
  });
});
