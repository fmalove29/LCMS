import { test, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { useLiveFixture } from "./live-fixture";

function seedCatalog(fixture: Awaited<ReturnType<typeof useLiveFixture>>) {
  fixture.state.brands.push({
    id: "BRD-test",
    name: "Test Brand",
    description: "Synthetic brand",
    active: true,
    version: 1,
  });
  fixture.state.categories.push({
    id: "CAT-test",
    name: "Test Category",
    description: "Synthetic category",
    active: true,
    version: 1,
  });
  fixture.state.products.push({
    id: "PRD-test",
    code: "TEST-01",
    name: "Test Product",
    brandId: "BRD-test",
    categoryId: "CAT-test",
    brand: "Test Brand",
    category: "Test Category",
    description: "Synthetic product",
    price: 12345,
    active: true,
    version: 1,
    status: "Available",
    icon: "Package",
  });
}

async function select(page: Page, label: string, option: string) {
  await page.getByRole("combobox", { name: label, exact: false }).click();
  await page.getByRole("option", { name: option, exact: true }).click();
}

test("staff maintain brands, categories and products with persisted centavo prices", async ({
  page,
}) => {
  const fixture = await useLiveFixture(page);
  await fixture.signIn();
  await page.goto("/products");
  await expect(
    page.getByRole("button", { name: "Add product", exact: true }),
  ).toBeDisabled();
  await expect(
    page.getByRole("heading", { name: "Set up brands and categories" }),
  ).toBeVisible();
  await page.goto("/products/brands");
  await page.getByRole("button", { name: "Add brand", exact: true }).click();
  await page.getByLabel("Brand name", { exact: false }).fill("New Brand");
  await page.getByLabel("Description", { exact: true }).fill("Synthetic brand");
  await page.getByRole("button", { name: "Save brand", exact: true }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(
    page.getByRole("cell", { name: "New Brand", exact: true }),
  ).toBeVisible();
  await page.goto("/products/categories");
  await page.getByRole("button", { name: "Add category", exact: true }).click();
  await page.getByLabel("Category name", { exact: false }).fill("New Category");
  await page
    .getByRole("button", { name: "Save category", exact: true })
    .click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.goto("/products");
  await page.getByRole("button", { name: "Add product", exact: true }).click();
  await page.getByLabel("Product code", { exact: false }).fill("sku-001");
  await page.getByLabel("Product name", { exact: false }).fill("New Product");
  await select(page, "Brand", "New Brand");
  await select(page, "Category", "New Category");
  await page.getByLabel("Selling price (PHP)", { exact: false }).fill("123.45");
  await page.getByRole("button", { name: "Save product", exact: true }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(
    page.getByRole("cell", { name: "SKU-001", exact: true }),
  ).toBeVisible();
  expect(fixture.commands.at(-1)).toMatchObject({
    p_action: "product.save",
    p_payload: {
      price: 12345,
      brandId: "BRD-saved-1",
      categoryId: "CAT-saved-1",
    },
  });
  await page
    .getByRole("button", { name: "Edit product New Product", exact: true })
    .click();
  await page
    .getByLabel("Product name", { exact: false })
    .fill("Updated Product");
  await page.getByLabel("Selling price (PHP)", { exact: false }).fill("234.56");
  await page.getByRole("button", { name: "Save product", exact: true }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  expect(fixture.commands.at(-1)?.p_payload).toMatchObject({
    version: 1,
    price: 23456,
  });
  await page.reload();
  await expect(
    page.getByRole("cell", { name: "Updated Product", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText("₱234.56", { exact: true }).first(),
  ).toBeVisible();
  await page.goto("/products/brands");
  await page
    .getByRole("button", { name: "Edit brand New Brand", exact: true })
    .click();
  await page.getByLabel("Brand name", { exact: false }).fill("Renamed Brand");
  await page.getByRole("button", { name: "Save brand", exact: true }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page
    .getByRole("link", { name: "1 products", exact: true })
    .first()
    .click();
  await expect(page).toHaveURL(/products\?brand=BRD-saved-1/);
  await expect(
    page.getByRole("combobox", { name: "Filter brand", exact: true }),
  ).toHaveText("Renamed Brand");
  await expect(
    page.getByRole("cell", { name: "Renamed Brand", exact: true }),
  ).toBeVisible();
  await page.screenshot({
    path: test.info().outputPath("product-catalog.png"),
    fullPage: true,
  });
  await page
    .getByRole("button", { name: "Edit product Updated Product", exact: true })
    .click();
  await page
    .getByRole("switch", { name: "Product active", exact: true })
    .click();
  await page.getByRole("button", { name: "Save product", exact: true }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await select(page, "Filter status", "Active");
  await expect(
    page.getByRole("cell", { name: "Updated Product", exact: true }),
  ).toHaveCount(0);
  await select(page, "Filter status", "Inactive");
  await expect(
    page.getByRole("cell", { name: "Updated Product", exact: true }),
  ).toBeVisible();
  await page.goto("/products/brands");
  await page
    .getByRole("button", { name: "Edit brand Renamed Brand", exact: true })
    .click();
  await page.getByRole("switch", { name: "Brand active", exact: true }).click();
  await page.getByRole("button", { name: "Save brand", exact: true }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(
    page.getByLabel("Catalog status: Inactive").first(),
  ).toBeVisible();
});

test("maintenance shows dependency, duplicate and stale-version errors without local writes", async ({
  page,
}) => {
  const fixture = await useLiveFixture(page);
  seedCatalog(fixture);
  await fixture.signIn();
  await page.goto("/products/brands");
  await page
    .getByRole("button", { name: "Edit brand Test Brand", exact: true })
    .click();
  await page.getByRole("switch", { name: "Brand active", exact: true }).click();
  await page.getByRole("button", { name: "Save brand", exact: true }).click();
  await expect(page.getByRole("dialog").getByRole("alert")).toContainText(
    "Deactivate or reassign active products",
  );
  expect(fixture.state.brands[0].active).toBe(true);
  await page.getByRole("button", { name: "Cancel", exact: true }).click();
  await page.getByRole("button", { name: "Add brand", exact: true }).click();
  await page.getByLabel("Brand name", { exact: false }).fill("test brand");
  await page.getByRole("button", { name: "Save brand", exact: true }).click();
  await expect(page.getByRole("dialog").getByRole("alert")).toHaveText(
    "A brand with this name already exists.",
  );
  expect(fixture.state.brands).toHaveLength(1);
  await page.getByRole("button", { name: "Cancel", exact: true }).click();
  await page.goto("/products");
  await page.getByRole("button", { name: "Add product", exact: true }).click();
  await page.getByLabel("Product code", { exact: false }).fill("test-01");
  await page
    .getByLabel("Product name", { exact: false })
    .fill("Duplicate Product");
  await select(page, "Brand", "Test Brand");
  await select(page, "Category", "Test Category");
  await page.getByLabel("Selling price (PHP)", { exact: false }).fill("50.00");
  await page.getByRole("button", { name: "Save product", exact: true }).click();
  await expect(page.getByRole("dialog").getByRole("alert")).toHaveText(
    "This product code is already in use.",
  );
  expect(fixture.state.products).toHaveLength(1);
  await page.getByRole("button", { name: "Cancel", exact: true }).click();
  await page
    .getByRole("button", { name: "Edit product Test Product", exact: true })
    .click();
  fixture.state.products[0].version = 2;
  await page.getByLabel("Selling price (PHP)", { exact: false }).fill("150.00");
  await page.getByRole("button", { name: "Save product", exact: true }).click();
  await expect(page.getByRole("dialog").getByRole("alert")).toHaveText(
    "This record changed. Refresh and try again.",
  );
  expect(fixture.state.products[0].price).toBe(12345);
});

test("customer clients cannot open catalog maintenance forms", async ({
  page,
}) => {
  const fixture = await useLiveFixture(page);
  fixture.state.isStaff = false;
  fixture.state.isOwner = false;
  await fixture.signIn();
  for (const path of ["/products/brands", "/products/categories"]) {
    await page.goto(path);
    await expect(
      page.getByRole("heading", { name: "Staff access required", exact: true }),
    ).toBeVisible();
    await expect(page.getByRole("button", { name: /^Add / })).toHaveCount(0);
  }
  expect(fixture.commands).toHaveLength(0);
});

for (const theme of ["light", "dark"] as const) {
  test(`product maintenance form adapts to mobile width in ${theme} mode`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 900 });
    await page.emulateMedia({ colorScheme: theme });
    const fixture = await useLiveFixture(page);
    seedCatalog(fixture);
    await fixture.signIn();
    await page.goto("/products");
    await page
      .getByRole("button", { name: "Add product", exact: true })
      .click();
    const dialog = page.getByRole("dialog", {
      name: "Add product",
      exact: true,
    });
    await expect(dialog).toBeVisible();
    await expect(page.locator("html")).toHaveJSProperty("scrollWidth", 320);
    const results = await new AxeBuilder({ page }).analyze();
    expect(results.violations).toEqual([]);
    await page.screenshot({
      path: test.info().outputPath(`product-form-${theme}.png`),
      fullPage: true,
    });
  });
}

test("staff upload, replace, and remove photos while customers see the saved image", async ({
  page,
}) => {
  const fixture = await useLiveFixture(page);
  seedCatalog(fixture);
  const { readFileSync } = await import("node:fs");
  const photo = readFileSync(
    new URL("../fixtures/product-image.png", import.meta.url),
  );
  await fixture.signIn();
  await page.goto("/products");
  await page
    .getByRole("button", { name: "Edit product Test Product", exact: true })
    .click();
  await page
    .getByLabel("Product image", { exact: true })
    .and(page.locator('input[type="file"]'))
    .setInputFiles({
      name: "synthetic.png",
      mimeType: "image/png",
      buffer: photo,
    });
  await expect(
    page
      .getByRole("dialog")
      .getByRole("img", { name: "Test Product", exact: true }),
  ).toHaveAttribute("src", /^blob:/);
  expect(fixture.uploadRequests).toHaveLength(0);
  await page.screenshot({
    path: test.info().outputPath("product-image-preview.png"),
    fullPage: true,
  });
  await page.getByRole("button", { name: "Save product", exact: true }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  expect(fixture.uploadRequests).toHaveLength(1);
  const original = fixture.state.products[0].imagePath;
  expect(original).toMatch(/^[a-f0-9-]{36}\/[a-f0-9-]{36}\.png$/);
  expect(fixture.commands.at(-1)?.p_payload).toMatchObject({
    imagePath: original,
    version: 1,
  });
  await page.reload();
  const thumbnail = page.getByRole("img", {
    name: "Test Product",
    exact: true,
  });
  await expect(thumbnail).toBeVisible();
  await expect
    .poll(() =>
      thumbnail.evaluate((node: HTMLImageElement) => node.naturalWidth),
    )
    .toBe(64);
  fixture.state.isStaff = false;
  fixture.state.isOwner = false;
  await page.goto("/products");
  const shopPhoto = page.locator(".shop-product-media img");
  await expect(shopPhoto).toBeVisible();
  await expect
    .poll(() =>
      shopPhoto.evaluate((node: HTMLImageElement) => node.naturalWidth),
    )
    .toBe(64);
  await page.screenshot({
    path: test.info().outputPath("customer-product-photo.png"),
    fullPage: true,
  });
  await page
    .getByRole("button", { name: "Order Test Product", exact: true })
    .click();
  await expect(
    page
      .getByRole("dialog")
      .getByRole("img", { name: "Test Product", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Cancel", exact: true }).click();
  fixture.state.isStaff = true;
  fixture.state.isOwner = true;
  await page.goto("/products");
  await page
    .getByRole("button", { name: "Edit product Test Product", exact: true })
    .click();
  await page
    .getByLabel("Product image", { exact: true })
    .and(page.locator('input[type="file"]'))
    .setInputFiles({
      name: "replacement.png",
      mimeType: "image/png",
      buffer: photo,
    });
  await page.getByRole("button", { name: "Remove image", exact: true }).click();
  await page
    .getByLabel("Product image", { exact: true })
    .and(page.locator('input[type="file"]'))
    .setInputFiles({
      name: "replacement.png",
      mimeType: "image/png",
      buffer: photo,
    });
  await expect(
    page
      .getByRole("dialog")
      .getByRole("img", { name: "Test Product", exact: true }),
  ).toHaveAttribute("src", /^blob:/);
  await page.getByRole("button", { name: "Save product", exact: true }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  expect(fixture.uploadRequests).toHaveLength(2);
  expect(fixture.state.products[0].imagePath).not.toBe(original);
  await page
    .getByRole("button", { name: "Edit product Test Product", exact: true })
    .click();
  await page.getByRole("button", { name: "Remove image", exact: true }).click();
  await page.getByRole("button", { name: "Save product", exact: true }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  expect(fixture.state.products[0].imagePath).toBeNull();
  expect(fixture.imageUploads.size).toBe(2);
  await page.reload();
  await expect(
    page.getByRole("img", { name: "Test Product", exact: true }),
  ).toHaveCount(0);
});

test("photo upload and catalog failures retain the form and reuse the saved upload", async ({
  page,
}) => {
  const fixture = await useLiveFixture(page);
  seedCatalog(fixture);
  const { readFileSync } = await import("node:fs");
  const photo = readFileSync(
    new URL("../fixtures/product-image.png", import.meta.url),
  );
  const uploads: string[] = [];
  let rejectUpload = true,
    rejectSave = true;
  await page.route("**/storage/v1/object/product-images/**", async (route) => {
    if (route.request().method() === "POST") {
      uploads.push(new URL(route.request().url()).pathname);
      if (rejectUpload) {
        rejectUpload = false;
        return route.fulfill({
          status: 503,
          json: { statusCode: "503", error: "Unavailable", message: "Retry" },
        });
      }
    }
    await route.fallback();
  });
  await page.route("**/rest/v1/rpc/execute_lending_command", async (route) => {
    if (rejectSave) {
      rejectSave = false;
      return route.fulfill({
        status: 409,
        json: { code: "40001", message: "Changed" },
      });
    }
    await route.fallback();
  });
  await fixture.signIn();
  await page.goto("/products");
  await page
    .getByRole("button", { name: "Edit product Test Product", exact: true })
    .click();
  await page
    .getByLabel("Product image", { exact: true })
    .and(page.locator('input[type="file"]'))
    .setInputFiles({ name: "retry.png", mimeType: "image/png", buffer: photo });
  await page.getByRole("button", { name: "Save product", exact: true }).click();
  await expect(page.getByRole("dialog").getByRole("alert")).toContainText(
    "Image upload failed",
  );
  expect(fixture.commands).toHaveLength(0);
  await page.getByRole("button", { name: "Save product", exact: true }).click();
  await expect(page.getByRole("dialog").getByRole("alert")).toHaveText(
    "This record changed. Refresh and try again.",
  );
  expect(uploads).toHaveLength(2);
  expect(uploads[0]).toBe(uploads[1]);
  await page.getByRole("button", { name: "Save product", exact: true }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  expect(uploads).toHaveLength(2);
  expect(fixture.commands).toHaveLength(1);
});

test("invalid photos are rejected and canceling a selection uploads nothing", async ({
  page,
}) => {
  const fixture = await useLiveFixture(page);
  seedCatalog(fixture);
  await page.setViewportSize({ width: 390, height: 900 });
  await fixture.signIn();
  await page.goto("/products");
  await page
    .getByRole("button", { name: "Edit product Test Product", exact: true })
    .click();
  const input = page
    .getByLabel("Product image", { exact: true })
    .and(page.locator('input[type="file"]'));
  for (const file of [
    {
      name: "not-an-image.svg",
      mimeType: "image/svg+xml",
      buffer: Buffer.from("<svg/>"),
    },
    {
      name: "too-large.png",
      mimeType: "image/png",
      buffer: Buffer.alloc(5 * 1024 * 1024 + 1),
    },
  ]) {
    await input.setInputFiles(file);
    await expect(page.getByRole("dialog").getByRole("alert")).toHaveText(
      "Choose a JPG, PNG or WebP image up to 5 MB.",
    );
    await expect(
      page.getByRole("button", { name: "Save product", exact: true }),
    ).toBeDisabled();
  }
  await page.getByRole("button", { name: "Cancel", exact: true }).click();
  expect(fixture.uploadRequests).toHaveLength(0);
  expect(fixture.commands).toHaveLength(0);
});
