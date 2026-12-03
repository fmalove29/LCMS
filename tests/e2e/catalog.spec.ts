import { test, expect } from "@playwright/test";
import { readFile, mkdir } from "node:fs/promises";

test("every React catalog specimen renders without runtime errors", async ({
  page,
}) => {
  test.setTimeout(240000);
  const groups = JSON.parse(
    await readFile("packages/design-tokens/catalog.json", "utf8"),
  ) as { items: string[] }[];
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  for (const label of groups.flatMap((group) => group.items)) {
    await page.goto(
      `/component-preview?section=${label.toLowerCase().replaceAll(" ", "-")}&theme=light`,
    );
    await expect(page.locator("body")).not.toBeEmpty();
    await expect(
      page.getByText("Application error:", { exact: false }),
    ).toHaveCount(0);
    expect(errors, label).toEqual([]);
  }
});

test("business routes require sign-in and never fall back to sample customers", async ({
  page,
}) => {
  for (const route of [
    "dashboard",
    "customers",
    "loans",
    "payments",
    "collections",
    "reports",
    "settings/loan-plans",
  ]) {
    await page.goto(`/${route}`, { waitUntil: "domcontentloaded" });
    await expect(
      page.getByRole("heading", { name: "Workspace unavailable", exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Sign in", exact: true }),
    ).toBeVisible();
    await expect(
      page.getByText("Amara Dela Cruz", { exact: true }),
    ).toHaveCount(0);
  }
});

test("studio dialog restores keyboard focus and preview controls remain isolated", async ({
  page,
}) => {
  await page.goto("/design-system?section=buttons");
  const frame = page.frameLocator(
    'iframe[title="Buttons interactive preview"]',
  );
  const trigger = frame.getByRole("button", {
    name: "Submit for review",
    exact: true,
  });
  await trigger.click();
  const dialog = frame.getByRole("dialog", {
    name: "Submit demo application?",
  });
  await expect(dialog).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
  await page.getByRole("switch", { name: "Disabled", exact: true }).click();
  await expect(
    frame.getByRole("button", { name: "Create customer", exact: true }),
  ).toBeDisabled();
});
