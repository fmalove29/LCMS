import { test, expect } from "@playwright/test";
import { useLiveFixture } from "./live-fixture";

test("the static initial page already includes normal navigation", async ({
  browser,
  baseURL,
}) => {
  const page = await browser.newPage({
    javaScriptEnabled: false,
    viewport: { width: 1440, height: 900 },
  });
  try {
    await page.goto(new URL("/dashboard", baseURL).href);
    const sidebar = page.locator(".sidebar").first();
    await expect(sidebar).toBeVisible();
    await expect(
      sidebar.getByRole("navigation", { name: "Main navigation" }),
    ).toBeVisible();
    await expect(
      sidebar.locator('[data-slot="skeleton"], [data-slot="progress"]'),
    ).toHaveCount(0);
    await expect(
      page.locator('#main-content [data-slot="page-skeleton"]'),
    ).toBeVisible();
  } finally {
    await page.close();
  }
});

for (const collapsed of [false, true]) {
  test(`page navigation leaves the ${collapsed ? "collapsed" : "expanded"} sidebar available`, async ({
    page,
  }) => {
    const fixture = await useLiveFixture(page);
    await fixture.signIn();
    let release!: () => void;
    const pending = new Promise<void>((resolve) => {
      release = resolve;
    });
    await page.route(
      (url) => url.pathname.startsWith("/customers"),
      async (route) => {
        if (route.request().headers().rsc === "1") await pending;
        await route.continue();
      },
    );
    try {
      await page.goto("/dashboard");
      await expect(
        page.getByRole("heading", { name: "Business Overview" }),
      ).toBeVisible();
      if (collapsed)
        await page
          .getByRole("button", { name: "Collapse sidebar", exact: true })
          .click();
      const navigation = page
        .locator('.sidebar a[href="/customers"]')
        .first()
        .click();
      const overlay = page.locator("#main-content > .page-loading-overlay");
      await expect(overlay).toBeVisible();
      await expect(page.locator(".sidebar").first()).toBeVisible();
      await expect(
        page.locator(
          '.sidebar [data-slot="skeleton"], .sidebar [data-slot="progress"]',
        ),
      ).toHaveCount(0);
      const sidebarBox = await page.locator(".sidebar").first().boundingBox();
      const overlayBox = await overlay.boundingBox();
      const barBox = await overlay.getByRole("progressbar").boundingBox();
      expect(overlayBox!.x).toBeGreaterThanOrEqual(
        sidebarBox!.x + sidebarBox!.width,
      );
      expect(barBox!.x).toBeGreaterThanOrEqual(
        sidebarBox!.x + sidebarBox!.width,
      );
      await page
        .getByRole("button", {
          name: collapsed ? "Expand sidebar" : "Collapse sidebar",
          exact: true,
        })
        .click();
      await expect(
        page.getByRole("button", {
          name: collapsed ? "Collapse sidebar" : "Expand sidebar",
          exact: true,
        }),
      ).toBeVisible();
      release();
      await navigation;
      await expect(
        page.getByRole("heading", { name: "Customers", exact: true }),
      ).toBeVisible();
      await expect(overlay).toHaveCount(0);
      await expect(
        page.getByRole("button", {
          name: collapsed ? "Collapse sidebar" : "Expand sidebar",
          exact: true,
        }),
      ).toBeVisible();
    } finally {
      release();
    }
  });
}

test("mobile navigation stays separate from pending page loading", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 800 });
  const fixture = await useLiveFixture(page);
  await fixture.signIn();
  let release!: () => void;
  const pending = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route(
    (url) => url.pathname.startsWith("/customers"),
    async (route) => {
      if (route.request().headers().rsc === "1") await pending;
      await route.continue();
    },
  );
  try {
    await page.goto("/dashboard");
    await expect(
      page.getByRole("heading", { name: "Business Overview" }),
    ).toBeVisible();
    await page
      .getByRole("button", { name: "Open navigation", exact: true })
      .click();
    const drawer = page.locator(".mobile-sidebar");
    const navigation = drawer
      .getByRole("link", { name: "Customer list", exact: true })
      .click();
    const overlay = page.locator("#main-content > .page-loading-overlay");
    await expect(overlay).toBeVisible();
    await expect(drawer).toBeHidden();
    await page
      .getByRole("button", { name: "Open navigation", exact: true })
      .click();
    await expect(drawer).toBeVisible();
    await expect(
      drawer.locator('[data-slot="skeleton"], [data-slot="progress"]'),
    ).toHaveCount(0);
    await drawer
      .getByRole("button", { name: "Close navigation", exact: true })
      .click();
    release();
    await navigation;
    await expect(
      page.getByRole("heading", { name: "Customers", exact: true }),
    ).toBeVisible();
    await expect(overlay).toHaveCount(0);
  } finally {
    release();
  }
});
