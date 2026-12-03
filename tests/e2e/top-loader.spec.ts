import { test, expect } from "@playwright/test";
import { useLiveFixture } from "./live-fixture";

test("the design system previews and toggles the shared top loader", async ({
  page,
}) => {
  await page.goto("/component-preview?section=top-loader&theme=dark");
  const loader = page.getByRole("progressbar", {
    name: "Loading demonstration page",
  });
  await expect(loader).toBeVisible();
  await expect(loader).toHaveCSS("position", "absolute");
  await expect(loader).toHaveCSS("top", "0px");
  await page.getByRole("button", { name: "Finish loading" }).click();
  await expect(loader).toHaveCount(0);
  await page.getByRole("button", { name: "Start loading" }).click();
  await expect(loader).toBeVisible();
});

test("initial loading stays at the page top and respects reduced motion", async ({
  page,
}) => {
  await useLiveFixture(page);
  let release!: () => void;
  const loading = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route("**/rest/v1/application_info*", async (route) => {
    await loading;
    await route.fallback();
  });
  await page.emulateMedia({ reducedMotion: "reduce" });
  try {
    await page.goto("/account", { waitUntil: "domcontentloaded" });
    const loader = page.getByRole("progressbar", { name: "Loading account" });
    await expect(
      page.getByRole("status", { name: "Loading account", exact: true }),
    ).toHaveAttribute("data-variant", "account");
    await expect(
      page.getByRole("textbox", { name: "Email address" }),
    ).toHaveCount(0);
    await expect(loader).toBeVisible();
    await expect(loader).toHaveCSS("position", "absolute");
    await expect(loader).toHaveCSS("top", "0px");
    await expect(loader).toHaveCSS("height", "4px");
    await expect(loader).not.toHaveAttribute("aria-valuenow");
    await expect(loader.locator('[data-slot="progress-indicator"]')).toHaveCSS(
      "animation-name",
      "none",
    );
    release();
    await expect(loader).toHaveCount(0);
    await expect(page.locator('[data-slot="page-skeleton"]')).toHaveCount(0);
    await expect(page.getByLabel("Email address")).toBeVisible();
  } finally {
    release();
  }
});

test("pending navigation shows a top loader until the destination is ready", async ({
  page,
}) => {
  const fixture = await useLiveFixture(page);
  let release!: () => void;
  const loading = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route(
    (url) => url.pathname.startsWith("/dashboard"),
    async (route) => {
      if (route.request().headers().rsc === "1") await loading;
      await route.continue();
    },
  );
  try {
    await fixture.signIn();
    const navigation = page
      .getByRole("link", { name: "Open lending workspace", exact: true })
      .click();
    const loader = page.getByRole("progressbar", {
      name: "Loading page",
      exact: true,
    });
    await expect(loader).toBeVisible();
    await expect(
      page.getByRole("status", { name: "Loading page", exact: true }),
    ).toHaveAttribute("data-variant", "workspace");
    await expect(loader).toHaveCSS("top", "0px");
    release();
    await navigation;
    await expect(
      page.getByRole("heading", { name: "Business Overview" }),
    ).toBeVisible();
    await expect(page.getByRole("progressbar")).toHaveCount(0);
  } finally {
    release();
  }
});
