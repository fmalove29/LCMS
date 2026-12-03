import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { mkdir } from "node:fs/promises";
import { useLiveFixture } from "./live-fixture";

test("customer enrollment accepts a six-character password and survives reload", async ({
  page,
}) => {
  const fixture = await useLiveFixture(page);
  await fixture.signIn();
  await page.goto("/customers/enrollment");
  await page.getByLabel("First name", { exact: false }).fill("Saved");
  await page.getByLabel("Last name", { exact: false }).fill("Customer");
  await page
    .getByLabel("Email address", { exact: false })
    .fill("saved@integration.invalid");
  await page.getByLabel("Initial password", { exact: false }).fill("Abc12!");
  await page
    .getByRole("button", { name: "Save customer", exact: true })
    .click();
  await expect(page).toHaveURL(/customers\/profile\?id=CUS-saved/);
  await expect(
    page.getByRole("heading", { name: "Saved Customer", exact: true }),
  ).toBeVisible();
  expect(fixture.enrollments[0]).toMatchObject({
    passwordSupplied: true,
    payload: { email: "saved@integration.invalid" },
  });
  expect(fixture.enrollments[0].requestId).toMatch(/^[0-9a-f-]{36}$/);
  await expect(
    page.getByText("Linked to Supabase Auth", { exact: true }),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Saved Customer", exact: true }),
  ).toBeVisible();
  await expect(page.getByText("Amara Dela Cruz", { exact: true })).toHaveCount(
    0,
  );
});

test("owner maintains whole-term interest and daily payment plans", async ({
  page,
}) => {
  const fixture = await useLiveFixture(page);
  await fixture.signIn();
  await page.goto("/settings/loan-plans");
  await page
    .getByRole("button", { name: "Add loan plan", exact: true })
    .click();
  await page
    .getByLabel("Plan name", { exact: false })
    .fill("60 day owner plan");
  await page
    .getByLabel("Payment term (calendar days)", { exact: false })
    .fill("60");
  await page
    .getByLabel("Interest rate (%) for the whole term", { exact: false })
    .fill("12");
  await page
    .getByRole("button", { name: "Save loan plan", exact: true })
    .click();
  await expect(
    page.getByRole("cell", { name: "60 day owner plan", exact: true }),
  ).toBeVisible();
  expect(fixture.commands.at(-1)?.p_payload).toMatchObject({
    interestKind: "flat_percent",
    interestValue: 12,
    termDays: 60,
  });
});

test("loan quote shows whole-term interest divided over daily payments", async ({
  page,
}) => {
  const fixture = await useLiveFixture(page);
  await fixture.signIn();
  await page.goto("/loans/application");
  await page.getByRole("combobox", { name: "Customer", exact: false }).click();
  await page
    .getByRole("option", { name: "Integration Customer", exact: true })
    .click();
  await page.getByRole("combobox", { name: "Loan plan", exact: false }).click();
  await page.getByRole("option", { name: /45 days/ }).click();
  await page
    .getByLabel("Principal amount (PHP)", { exact: false })
    .fill("20000");
  await page.getByLabel("Principal amount (PHP)", { exact: false }).blur();
  await expect(page.getByText("₱22,000.00", { exact: true })).toBeVisible();
  await expect(page.getByText("₱488.88", { exact: true })).toBeVisible();
  await expect(page.getByText("₱489.28", { exact: true })).toBeVisible();
  await page
    .getByRole("button", { name: "Save application", exact: true })
    .click();
  await expect(page).toHaveURL(/loans\/details\?id=LN-saved/);
  expect(fixture.commands.at(-1)?.p_payload).toMatchObject({
    customerId: "CUS-test",
    planId: "PLAN-test",
    principal: 2000000,
  });
});

test("payment posting and reversal call guarded RPCs with the saved version", async ({
  page,
}) => {
  const fixture = await useLiveFixture(page);
  fixture.state.payments[0].status = "Pending";
  fixture.state.payments[0].version = 1;
  await fixture.signIn();
  await page.goto("/payments/record?id=PAY-test");
  await page.getByRole("button", { name: "Post payment", exact: true }).click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Confirm post", exact: true })
    .click();
  await expect(
    page.getByLabel("Payment status: Posted", { exact: false }),
  ).toBeVisible();
  expect(fixture.commands.at(-1)?.p_payload).toMatchObject({
    id: "PAY-test",
    version: 1,
  });
  await page
    .getByRole("button", { name: "Reverse payment", exact: true })
    .click();
  await expect(
    page
      .getByRole("dialog")
      .getByRole("button", { name: "Confirm reverse", exact: true }),
  ).toBeDisabled();
  await page
    .getByLabel("Reversal reason", { exact: false })
    .fill("Synthetic review correction");
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Confirm reverse", exact: true })
    .click();
  await expect(
    page.getByLabel("Payment status: Reversed", { exact: false }),
  ).toBeVisible();
  expect(fixture.commands.at(-1)?.p_payload).toMatchObject({
    id: "PAY-test",
    version: 2,
    reason: "Synthetic review correction",
  });
});

test("live forms adapt at narrow widths and both themes have accessible structure", async ({
  page,
}) => {
  test.setTimeout(300000);
  const fixture = await useLiveFixture(page);
  await fixture.signIn();
  await mkdir("docs/screenshots", { recursive: true });
  for (const mode of ["light", "dark"]) {
    await page.addInitScript(
      (value) => localStorage.setItem("theme", value),
      mode,
    );
    for (const width of [1440, 768, 390, 320]) {
      await page.setViewportSize({ width, height: 1000 });
      for (const route of [
        "dashboard",
        "customers/enrollment",
        "loans/application",
        "payments/record",
        "settings/loan-plans",
      ]) {
        await page.goto(`/${route}`, { waitUntil: "domcontentloaded" });
        await expect(
          page.getByRole("heading", { level: 1 }).first(),
        ).toBeVisible();
        await expect
          .poll(() =>
            page.evaluate(
              () =>
                document.documentElement.scrollWidth -
                document.documentElement.clientWidth,
            ),
          )
          .toBeLessThanOrEqual(1);
        if (width === 1440 || width === 390)
          await page.screenshot({
            path: `docs/screenshots/live-${route.replaceAll("/", "-")}-${mode}-${width}.png`,
            fullPage: true,
          });
      }
    }
    await page.setViewportSize({ width: 1280, height: 900 });
    for (const route of [
      "customers/enrollment",
      "loans/application",
      "payments/record",
      "settings/loan-plans",
    ]) {
      await page.goto(`/${route}`, { waitUntil: "domcontentloaded" });
      await expect(
        page.getByRole("heading", { level: 1 }).first(),
      ).toBeVisible();
      const result = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
        .analyze();
      expect(
        result.violations.map((v) => ({
          id: v.id,
          nodes: v.nodes.map((n) => n.target),
        })),
      ).toEqual([]);
    }
  }
});

test("signing out removes access to the previously loaded financial workspace", async ({
  page,
}) => {
  const fixture = await useLiveFixture(page);
  await fixture.signIn();
  await page.goto("/customers");
  await expect(
    page.getByRole("cell", { name: "Integration Customer", exact: true }),
  ).toBeVisible();
  await page.goto("/account");
  await page.getByRole("button", { name: "Sign out", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Sign in", exact: true }),
  ).toBeVisible();
  await page.goto("/customers");
  await expect(
    page.getByRole("heading", { name: "Workspace unavailable", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText("Integration Customer", { exact: true }),
  ).toHaveCount(0);
});
