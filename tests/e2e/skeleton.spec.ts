import { test, expect } from "@playwright/test";
import { useLiveFixture } from "./live-fixture";

test("Skeleton catalog supports layout selection, completion and reduced motion", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/component-preview?section=skeleton&theme=dark");
  const skeleton = page.getByRole("status", {
    name: "Loading demonstration page",
    exact: true,
  });
  await expect(skeleton).toHaveAttribute("aria-busy", "true");
  await expect(skeleton.locator('[data-slot="skeleton"]').first()).toHaveCSS(
    "animation-name",
    "none",
  );
  await expect(page.locator("html")).toHaveJSProperty("scrollWidth", 320);
  await page.getByRole("combobox", { name: "Page layout" }).click();
  await page.getByRole("option", { name: "Account", exact: true }).click();
  await expect(skeleton).toHaveAttribute("data-variant", "account");
  await page.getByRole("button", { name: "Finish loading" }).click();
  await expect(skeleton).toHaveCount(0);
  await page.getByRole("button", { name: "Start loading" }).click();
  await expect(skeleton).toBeVisible();
});

for (const outcome of ["success", "error"] as const) {
  test(`workspace page skeleton clears on ${outcome}`, async ({ page }) => {
    const fixture = await useLiveFixture(page);
    await fixture.signIn();
    let release!: () => void;
    const pending = new Promise<void>((resolve) => {
      release = resolve;
    });
    await page.route("**/rest/v1/rpc/lending_workspace", async (route) => {
      await pending;
      if (outcome === "error")
        return route.fulfill({
          status: 503,
          json: { message: "Synthetic failure" },
        });
      await route.fallback();
    });
    try {
      await page.goto("/dashboard", { waitUntil: "domcontentloaded" });
      const skeleton = page.getByRole("status", {
        name: "Loading saved records",
        exact: true,
      });
      await expect(skeleton).toBeVisible();
      const sidebar = page.locator(".sidebar").first();
      await expect(sidebar).toBeVisible();
      await expect(
        sidebar.locator('[data-slot="skeleton"], [data-slot="progress"]'),
      ).toHaveCount(0);
      await page
        .getByRole("button", { name: "Collapse sidebar", exact: true })
        .click();
      await expect(page.locator(".app-shell")).toHaveClass(/sidebar-collapsed/);
      const sidebarBox = await sidebar.boundingBox();
      const loaderBox = await page
        .getByRole("progressbar", { name: "Loading saved records" })
        .boundingBox();
      expect(loaderBox!.x).toBeGreaterThanOrEqual(
        sidebarBox!.x + sidebarBox!.width,
      );
      await expect(skeleton).toHaveAttribute("data-variant", "workspace");
      await expect(
        skeleton.locator('[data-slot="skeleton"]').first(),
      ).toHaveAttribute("aria-hidden", "true");
      await expect(
        page.getByRole("heading", { name: "Business Overview" }),
      ).toHaveCount(0);
      release();
      await expect(skeleton).toHaveCount(0);
      await expect(page.locator(".app-shell")).toHaveClass(/sidebar-collapsed/);
      await expect(page.getByRole("progressbar")).toHaveCount(0);
      await expect(
        page.getByRole("heading", {
          name:
            outcome === "success"
              ? "Business Overview"
              : "Workspace unavailable",
          exact: true,
        }),
      ).toBeVisible();
    } finally {
      release();
    }
  });
}
