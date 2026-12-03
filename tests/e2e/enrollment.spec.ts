import { test, expect } from "@playwright/test";
import { useLiveFixture } from "./live-fixture";

test("enrollment retries keep the same request UUID after an incomplete account link", async ({
  page,
}) => {
  const fixture = await useLiveFixture(page);
  const keys: string[] = [];
  await page.route("**/functions/v1/enroll-customer", async (route) => {
    keys.push(route.request().postDataJSON().requestId);
    if (keys.length === 1)
      return route.fulfill({
        status: 503,
        json: { code: "enrollment_incomplete" },
      });
    await route.fallback();
  });
  await fixture.signIn();
  await page.goto("/customers/enrollment");
  await page.getByLabel("First name", { exact: false }).fill("Retry");
  await page.getByLabel("Last name", { exact: false }).fill("Customer");
  await page
    .getByLabel("Email address", { exact: false })
    .fill("retry@integration.invalid");
  await page
    .getByLabel("Initial password", { exact: false })
    .fill("SyntheticOnly123!");
  await page
    .getByRole("button", { name: "Save customer", exact: true })
    .click();
  await expect(
    page.getByRole("alert").filter({ hasText: "Retry with the same details" }),
  ).toContainText("Retry with the same details");
  await page
    .getByRole("button", { name: "Save customer", exact: true })
    .click();
  await expect(page).toHaveURL(/customers\/profile\?id=CUS-saved/);
  expect(keys).toHaveLength(2);
  expect(keys[0]).toBe(keys[1]);
  expect(fixture.enrollments).toHaveLength(1);
  await expect(
    page.getByText("Linked to Supabase Auth", { exact: true }),
  ).toBeVisible();
});

test("an existing Auth email is rejected without navigating or replacing the staff session", async ({
  page,
}) => {
  const fixture = await useLiveFixture(page);
  await page.route("**/functions/v1/enroll-customer", (route) =>
    route.fulfill({
      status: 409,
      json: { code: "email_exists", message: "internal Auth details" },
    }),
  );
  await fixture.signIn();
  await page.goto("/customers/enrollment");
  await page.getByLabel("First name", { exact: false }).fill("Duplicate");
  await page.getByLabel("Last name", { exact: false }).fill("Customer");
  await page
    .getByLabel("Email address", { exact: false })
    .fill("duplicate@integration.invalid");
  await page
    .getByLabel("Initial password", { exact: false })
    .fill("SyntheticOnly123!");
  await page
    .getByRole("button", { name: "Save customer", exact: true })
    .click();
  await expect(
    page
      .getByRole("alert")
      .filter({ hasText: "An Auth account already uses this email" }),
  ).toContainText("An Auth account already uses this email");
  await expect(page.getByText("internal Auth details")).toHaveCount(0);
  await expect(page).toHaveURL(/customers\/enrollment$/);
  expect(fixture.enrollments).toHaveLength(0);
  await page.goto("/account");
  await expect(
    page.getByText("Signed in as owner@integration.invalid"),
  ).toBeVisible();
});
