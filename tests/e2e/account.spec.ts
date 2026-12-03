import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { useLiveFixture } from "./live-fixture";

for (const theme of ["light", "dark"] as const) {
  for (const width of [1440, 390, 320]) {
    test(`account sign-in fits ${width}px in ${theme} mode`, async ({
      page,
    }) => {
      await useLiveFixture(page);
      await page.setViewportSize({ width, height: 900 });
      await page.addInitScript(
        (value) => localStorage.setItem("theme", value),
        theme,
      );
      await page.goto("/account");
      await expect(
        page.getByRole("heading", { name: "Welcome back", exact: true }),
      ).toBeVisible();
      await expect(page.getByLabel("Email address")).toHaveAttribute(
        "autocomplete",
        "username",
      );
      await expect(
        page.locator('input[autocomplete="current-password"]'),
      ).toHaveAttribute("type", "password");
      await page
        .getByRole("button", { name: "Show password", exact: true })
        .click();
      await expect(
        page.locator('input[autocomplete="current-password"]'),
      ).toHaveAttribute("type", "text");
      await page
        .getByRole("button", { name: "Hide password", exact: true })
        .click();
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth,
        ),
      ).toBe(true);
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
      await page.screenshot({
        path: test.info().outputPath(`account-${theme}-${width}.png`),
        fullPage: true,
      });
    });
  }
}

test("failed sign-in preserves inputs, focuses the error, and can be retried", async ({
  page,
}) => {
  await useLiveFixture(page);
  let failed = true;
  await page.route("**/auth/v1/token**", async (route) => {
    if (failed) {
      failed = false;
      return route.fulfill({
        status: 400,
        json: {
          error: "invalid_grant",
          error_description: "Invalid login credentials",
        },
      });
    }
    await route.fallback();
  });
  await page.goto("/account");
  await page.getByLabel("Email address").fill("owner@integration.invalid");
  await page
    .locator('input[autocomplete="current-password"]')
    .fill("SyntheticFixtureOnly123!");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "Sign-in failed",
  );
  await expect(page.getByRole("main").getByRole("alert")).toBeFocused();
  await expect(page.getByLabel("Email address")).toHaveValue(
    "owner@integration.invalid",
  );
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "You’re signed in", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Open lending workspace", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Sign out", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Welcome back", exact: true }),
  ).toBeVisible();
  await expect(
    page.locator('input[autocomplete="current-password"]'),
  ).toHaveValue("");
});

test("signed-in account fits a small screen", async ({ page }) => {
  const f = await useLiveFixture(page);
  await f.signIn();
  await page.setViewportSize({ width: 320, height: 800 });
  await expect(
    page.getByRole("heading", { name: "You’re signed in", exact: true }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
  await page.screenshot({
    path: test.info().outputPath("account-signed-in-mobile.png"),
    fullPage: true,
  });
});

test("connection errors offer a local retry", async ({ page }) => {
  await useLiveFixture(page);
  let failed = true;
  await page.route("**/rest/v1/application_info*", async (route) => {
    if (failed)
      return route.fulfill({
        status: 503,
        json: { message: "Temporary failure" },
      });
    await route.fallback();
  });
  await page.goto("/account");
  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "Unable to connect",
  );
  failed = false;
  await page
    .getByRole("button", { name: "Retry connection", exact: true })
    .click();
  await expect(page.getByLabel("Email address")).toBeVisible();
  await expect(page.getByRole("main").getByRole("alert")).toHaveCount(0);
});

test("account theme control switches between light and dark", async ({
  page,
}) => {
  await useLiveFixture(page);
  await page.addInitScript(() => localStorage.setItem("theme", "light"));
  await page.goto("/account");
  await expect(
    page.getByRole("heading", { name: "Welcome back", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Change theme", exact: true }).click();
  await expect(page.locator("html")).toHaveClass(/dark/);
  await page.getByRole("button", { name: "Change theme", exact: true }).click();
  await expect(page.locator("html")).toHaveClass(/light/);
});
