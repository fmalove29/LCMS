import { test, expect } from "@playwright/test";

test("Select supports keyboard choice, clearing, disabled options and focus restoration", async ({
  page,
}) => {
  await page.goto("/component-preview?section=select&theme=light");
  const trigger = page.getByRole("combobox", { name: "Payment method" });
  await expect(trigger).toHaveAttribute("data-slot", "select-trigger");
  await expect(trigger).toHaveText("Choose a payment method");
  await expect(trigger).toHaveAccessibleDescription(
    "Choose how this demonstration payment was received.",
  );
  await trigger.focus();
  await page.keyboard.press("Space");
  await expect(page.getByRole("listbox")).toBeVisible();
  await expect(
    page.getByRole("option", { name: "Cash", exact: true }),
  ).toBeFocused();
  await expect(
    page.getByRole("option", { name: "Check (unavailable)" }),
  ).toBeDisabled();
  await page.keyboard.press("b");
  await expect(
    page.getByRole("option", { name: "Bank Transfer", exact: true }),
  ).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(trigger).toHaveText("Bank Transfer");
  await expect(trigger).toBeFocused();
  await page.getByRole("button", { name: "Clear selection" }).click();
  await expect(trigger).toHaveText("Choose a payment method");
  await trigger.click();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("listbox")).toHaveCount(0);
  await expect(trigger).toBeFocused();
});

for (const theme of ["light", "dark"]) {
  test(`Select exposes error and disabled states at mobile width in ${theme} mode`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await page.goto(
      `/component-preview?section=select&theme=${theme}&error=1&disabled=1`,
    );
    const trigger = page.getByRole("combobox", { name: "Payment method" });
    await expect(trigger).toBeDisabled();
    await expect(trigger).toHaveAttribute("aria-invalid", "true");
    await expect(trigger).toHaveAccessibleDescription(
      "Choose a payment method before continuing.",
    );
    await expect(page.locator("html")).toHaveJSProperty("scrollWidth", 320);
  });
}
