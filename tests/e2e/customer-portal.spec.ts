import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { useLiveFixture } from "./live-fixture";

async function customerFixture(page: Parameters<typeof useLiveFixture>[0]) {
  const fixture = await useLiveFixture(page);
  fixture.state.isStaff = false;
  fixture.state.isOwner = false;
  fixture.state.brands.push({
    id: "BRD-test",
    name: "Test Brand",
    description: "",
    active: true,
    version: 1,
  });
  fixture.state.categories.push({
    id: "CAT-test",
    name: "Test Category",
    description: "",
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
  return fixture;
}

test("customer navigation shows own loans and persists an order after confirmation", async ({
  page,
}) => {
  const fixture = await customerFixture(page);
  await page.route("**/rest/v1/rpc/execute_lending_command", async (route) => {
    const command = route.request().postDataJSON();
    fixture.commands.push(command);
    expect(command.p_action).toBe("order.place");
    expect(command.p_payload).toEqual({
      productId: "PRD-test",
      productVersion: 1,
      quantity: 2,
    });
    expect(command.p_request_id).toMatch(/^[a-f0-9-]{36}$/);
    fixture.state.orders.push({
      id: "ORD-test",
      customerId: "CUS-test",
      productId: "PRD-test",
      productCode: "TEST-01",
      productName: "Test Product",
      unitPrice: 12345,
      quantity: 2,
      total: 24690,
      status: "Pending",
      createdAt: "2026-12-02T10:00:00Z",
    });
    await route.fulfill({ json: { id: "ORD-test" } });
  });
  await fixture.signIn();
  await page.goto("/dashboard");
  await expect(
    page.getByRole("heading", { name: "Welcome, Integration" }),
  ).toBeVisible();
  const nav = page.getByRole("navigation", { name: "Main navigation" }).first();
  await expect(
    nav.getByRole("link", { name: "My loans", exact: true }),
  ).toBeVisible();
  await expect(
    nav.getByRole("link", { name: "Customer enrollment", exact: true }),
  ).toHaveCount(0);
  await expect(
    nav.getByRole("link", { name: "Record payment", exact: true }),
  ).toHaveCount(0);
  await page.getByRole("link", { name: "View my loans", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "My Loans", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Create application", exact: true }),
  ).toHaveCount(0);
  await page.goto("/loans/details?id=another-customer-loan");
  await expect(
    page.getByRole("heading", { name: "Record not found" }),
  ).toBeVisible();
  await page.goto("/products");
  await page
    .getByRole("button", { name: "Order Test Product", exact: true })
    .click();
  await page.getByLabel("Quantity", { exact: true }).fill("2");
  await expect(
    page.getByRole("dialog").getByText("₱246.90", { exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Place order", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Order placed", exact: true }),
  ).toBeVisible();
  await page.getByRole("link", { name: "View my orders", exact: true }).click();
  await expect(
    page.getByRole("cell", { name: "ORD-test", exact: true }),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.getByRole("cell", { name: "₱246.90", exact: true }),
  ).toBeVisible();
  expect(fixture.commands).toHaveLength(1);
});

test("failed order keeps the reviewed values and reuses the request UUID on retry", async ({
  page,
}) => {
  const fixture = await customerFixture(page);
  await page.route("**/rest/v1/rpc/execute_lending_command", async (route) => {
    fixture.commands.push(route.request().postDataJSON());
    await route.fulfill({ status: 503, json: { message: "Unavailable" } });
  });
  await fixture.signIn();
  await page.goto("/products");
  await page
    .getByRole("button", { name: "Order Test Product", exact: true })
    .click();
  await page.getByLabel("Quantity", { exact: true }).fill("0");
  await expect(
    page.getByRole("button", { name: "Place order", exact: true }),
  ).toBeDisabled();
  await page.getByLabel("Quantity", { exact: true }).fill("3");
  await page.getByRole("button", { name: "Place order", exact: true }).click();
  await expect(page.getByRole("dialog").getByRole("alert")).toBeVisible();
  await expect(page.getByLabel("Quantity", { exact: true })).toHaveValue("3");
  await page.getByRole("button", { name: "Place order", exact: true }).click();
  await expect.poll(() => fixture.commands.length).toBe(2);
  expect(fixture.commands[0].p_request_id).toBe(
    fixture.commands[1].p_request_id,
  );
  await expect(
    page.getByRole("heading", { name: "Order placed", exact: true }),
  ).toHaveCount(0);
});

for (const theme of ["light", "dark"] as const) {
  test(`customer product review fits a narrow screen in ${theme} mode`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.emulateMedia({ colorScheme: theme, reducedMotion: "reduce" });
    const fixture = await customerFixture(page);
    await fixture.signIn();
    await page.evaluate((value) => localStorage.setItem("theme", value), theme);
    await page.goto("/products");
    await page
      .getByRole("button", { name: "Order Test Product", exact: true })
      .click();
    await expect(
      page.getByRole("heading", { name: "Review your order", exact: true }),
    ).toBeVisible();
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page.screenshot({
      path: test.info().outputPath(`customer-order-${theme}.png`),
      fullPage: true,
    });
  });
}

test("unlinked customers cannot browse or order products", async ({ page }) => {
  const fixture = await customerFixture(page);
  fixture.state.currentCustomerId = null;
  fixture.state.customers = [];
  await fixture.signIn();
  await page.goto("/products");
  await expect(
    page.getByRole("heading", { name: "Enrolled customer account required" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Order Test Product" }),
  ).toHaveCount(0);
  expect(fixture.commands).toHaveLength(0);
});

async function storefrontFixture(page: Parameters<typeof useLiveFixture>[0]) {
  const fixture = await customerFixture(page);
  fixture.state.brands.push({
    id: "BRD-home",
    name: "Home & Co.",
    description: "",
    active: true,
    version: 1,
  });
  fixture.state.categories.push({
    id: "CAT-home",
    name: "Home & living",
    description: "",
    active: true,
    version: 1,
  });
  fixture.state.categories[0].name = "Everyday essentials";
  fixture.state.products = [
    {
      name: "Everyday backpack",
      price: 149900,
      description: "A practical carryall for your daily routine.",
      home: false,
    },
    {
      name: "Wireless headphones",
      price: 219900,
      description: "Make room for your favorite sound.",
      home: false,
    },
    {
      name: "Desk lamp",
      price: 89900,
      description: "A little light for your workspace.",
      home: true,
    },
    {
      name: "Compact coffee maker",
      price: 329900,
      description: "Start your morning with a fresh cup.",
      home: true,
    },
    {
      name: "Stainless tumbler",
      price: 49900,
      description: "Your daily companion, wherever you go.",
      home: false,
    },
    {
      name: "Table fan",
      price: 129900,
      description: "Comfort for the spaces you use most.",
      home: true,
    },
  ].map((value, index) => ({
    ...fixture.state.products[0],
    id: `PRD-shop-${index}`,
    code: `SHOP-0${index}`,
    name: value.name,
    price: value.price,
    description: value.description,
    brandId: value.home ? "BRD-home" : "BRD-test",
    brand: value.home ? "Home & Co." : "Test Brand",
    categoryId: value.home ? "CAT-home" : "CAT-test",
    category: value.home ? "Home & living" : "Everyday essentials",
  }));
  fixture.state.products.push({
    ...fixture.state.products[0],
    id: "PRD-hidden",
    name: "Hidden inactive product",
    active: false,
  });
  return fixture;
}

test("customer storefront combines search, categories, brands, prices, and sorting without writes", async ({
  page,
}) => {
  const fixture = await storefrontFixture(page);
  await fixture.signIn();
  await page.goto("/products");
  const products = page.getByRole("list", { name: "Products", exact: true });
  await expect(products.getByRole("listitem")).toHaveCount(6);
  await expect(
    page.getByRole("button", {
      name: "Order Hidden inactive product",
      exact: true,
    }),
  ).toHaveCount(0);
  await page
    .getByRole("navigation", { name: "Shop categories" })
    .getByRole("button", { name: "Home & living" })
    .click();
  await expect(products.getByRole("listitem")).toHaveCount(3);
  await page.getByLabel("Search products", { exact: true }).fill("coffee");
  await expect(products.getByRole("listitem")).toHaveCount(1);
  await expect(
    products.getByRole("heading", {
      name: "Compact coffee maker",
      exact: true,
    }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Remove search coffee", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Clear all", exact: true })
    .first()
    .click();
  await page
    .getByRole("checkbox", { name: "Home & Co.", exact: false })
    .check();
  await expect(products.getByRole("listitem")).toHaveCount(3);
  await page.getByLabel("Maximum price (PHP)", { exact: true }).fill("1500");
  await expect(products.getByRole("listitem")).toHaveCount(2);
  await page
    .getByRole("combobox", { name: "Sort products", exact: true })
    .click();
  await page
    .getByRole("option", { name: "Price, high to low", exact: true })
    .click();
  await expect(
    products.getByRole("listitem").first().getByRole("heading"),
  ).toHaveText("Table fan");
  await page.getByLabel("Minimum price (PHP)", { exact: true }).fill("2000");
  await expect(
    page.getByText("Maximum price must be at least the minimum.", {
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", {
      name: "No products match your filters",
      exact: true,
    }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Clear filters", exact: true })
    .click();
  await expect(products.getByRole("listitem")).toHaveCount(6);
  expect(fixture.commands).toHaveLength(0);
});

for (const theme of ["light", "dark"] as const) {
  for (const width of [1440, 390, 320]) {
    test(`storefront grid and filters are accessible at ${width}px in ${theme} mode`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 1000 });
      await page.emulateMedia({ colorScheme: theme, reducedMotion: "reduce" });
      const fixture = await storefrontFixture(page);
      await fixture.signIn();
      await page.evaluate(
        (value) => localStorage.setItem("theme", value),
        theme,
      );
      await page.goto("/products");
      const grid = page.getByRole("list", { name: "Products", exact: true });
      await expect(grid.getByRole("listitem")).toHaveCount(6);
      await page.screenshot({
        path: test.info().outputPath(`storefront-${theme}-${width}.png`),
        fullPage: true,
      });
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
      if (width < 700) {
        await expect(
          page.getByRole("checkbox", { name: "Home & Co.", exact: false }),
        ).toBeHidden();
        await page
          .getByRole("button", { name: "Filters", exact: true })
          .click();
      }
      await expect(
        page.getByRole("checkbox", { name: "Home & Co.", exact: false }),
      ).toBeVisible();
      await page.screenshot({
        path: test
          .info()
          .outputPath(`storefront-filters-${theme}-${width}.png`),
        fullPage: true,
      });
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
      await page
        .getByRole("checkbox", { name: "Home & Co.", exact: false })
        .check();
      await expect(grid.getByRole("listitem")).toHaveCount(3);
      if (width < 700) {
        await page
          .getByRole("button", { name: "Filters (1)", exact: true })
          .click();
        await expect(
          page.getByRole("checkbox", { name: "Home & Co.", exact: false }),
        ).toBeHidden();
      }
      const productImage = grid.getByRole("button", {
        name: "View details for Desk lamp",
        exact: true,
      });
      await productImage.focus();
      await productImage.press("Enter");
      await expect(
        page.getByRole("heading", { name: "Review your order", exact: true }),
      ).toBeVisible();
      await expect(
        page.getByRole("dialog").getByText("₱899.00", { exact: true }),
      ).toHaveCount(2);
      expect(fixture.commands).toHaveLength(0);
    });
  }
}

test("storefront pages keep a large collection browsable", async ({ page }) => {
  const fixture = await customerFixture(page);
  const template = fixture.state.products[0];
  fixture.state.products = Array.from({ length: 13 }, (_, index) => ({
    ...template,
    id: `PRD-page-${index}`,
    name: `Product ${String(index + 1).padStart(2, "0")}`,
  }));
  await fixture.signIn();
  await page.goto("/products");
  const products = page.getByRole("list", { name: "Products", exact: true });
  await expect(products.getByRole("listitem")).toHaveCount(12);
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await expect(products.getByRole("listitem")).toHaveCount(1);
  await expect(
    products.getByRole("heading", { name: "Product 13", exact: true }),
  ).toBeVisible();
  await page.getByLabel("Search products", { exact: true }).fill("Product 01");
  await expect(
    products.getByRole("heading", { name: "Product 01", exact: true }),
  ).toBeVisible();
  expect(fixture.commands).toHaveLength(0);
});
