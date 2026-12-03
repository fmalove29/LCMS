import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { useLiveFixture } from "./live-fixture";

async function catalog(
  page: Parameters<typeof useLiveFixture>[0],
  customer = true,
) {
  const f = await useLiveFixture(page);
  f.state.isStaff = !customer;
  f.state.isOwner = !customer;
  f.state.brands.push({
    id: "pre-brand",
    name: "Test Brand",
    description: "",
    active: true,
    version: 1,
  });
  f.state.categories.push({
    id: "pre-category",
    name: "Test Category",
    description: "",
    active: true,
    version: 1,
  });
  f.state.products.push({
    id: "pre-product",
    code: "PRE-01",
    name: "Preorder product",
    brandId: "pre-brand",
    categoryId: "pre-category",
    brand: "Test Brand",
    category: "Test Category",
    description: "Synthetic product",
    price: 50000,
    active: true,
    version: 1,
    status: "Available",
    icon: "Package",
    availableQuantity: 0,
    allowPreorder: true,
  });
  return f;
}

test("zero-stock pre-order requires explicit consent and reuses UUID after a failed response", async ({
  page,
}) => {
  const f = await catalog(page);
  const requests: { p_request_id: string; p_payload: unknown }[] = [];
  await page.route("**/rest/v1/rpc/execute_lending_command", async (route) => {
    const body = route.request().postDataJSON();
    requests.push(body);
    expect(body.p_action).toBe("order.place");
    expect(body.p_payload).toEqual({
      productId: "pre-product",
      productVersion: 1,
      quantity: 3,
      preorderConsent: true,
    });
    if (requests.length === 1)
      return route.fulfill({
        status: 503,
        json: { code: "503", message: "Temporary outage" },
      });
    f.state.orders.push({
      id: "ORD-pre",
      customerId: "CUS-test",
      productId: "pre-product",
      productCode: "PRE-01",
      productName: "Preorder product",
      unitPrice: 50000,
      quantity: 3,
      total: 150000,
      status: "Pending",
      preorderConsent: true,
      allocatedQuantity: 0,
      outstandingQuantity: 0,
      version: 1,
      createdAt: "2026-12-03T00:00:00Z",
    });
    return route.fulfill({ json: { id: "ORD-pre" } });
  });
  await f.signIn();
  await page.goto("/products");
  await page
    .getByRole("button", { name: "Pre-order Preorder product", exact: true })
    .click();
  await page.getByLabel("Quantity", { exact: true }).fill("3");
  const place = page.getByRole("button", {
    name: "Place pre-order",
    exact: true,
  });
  await expect(place).toBeDisabled();
  await page
    .getByRole("checkbox", {
      name: "I agree to pre-order unavailable units",
      exact: true,
    })
    .check();
  await expect(place).toBeEnabled();
  await page.setViewportSize({ width: 390, height: 844 });
  expect(
    (await new AxeBuilder({ page }).include('[role="dialog"]').analyze())
      .violations,
  ).toEqual([]);
  await page.screenshot({
    path: test.info().outputPath("preorder-review-mobile.png"),
    fullPage: true,
  });
  await place.click();
  await expect(page.getByRole("alert")).toContainText("could not be saved");
  await place.click();
  await expect(
    page.getByRole("heading", { name: "Order placed", exact: true }),
  ).toBeVisible();
  expect(requests).toHaveLength(2);
  expect(requests[1].p_request_id).toBe(requests[0].p_request_id);
  await page.getByRole("link", { name: "View my orders", exact: true }).click();
  await expect(
    page
      .getByRole("article")
      .filter({ hasText: "ORD-pre" })
      .getByText("Pre-order", { exact: true }),
  ).toBeVisible();
});

test("a partial-stock request requires consent only for the shortage", async ({
  page,
}) => {
  const f = await catalog(page);
  f.state.products[0].availableQuantity = 2;
  await f.signIn();
  await page.goto("/products");
  await page
    .getByRole("button", { name: "Order Preorder product", exact: true })
    .click();
  await page.getByLabel("Quantity", { exact: true }).fill("5");
  await expect(
    page.getByText("I agree to pre-order 3 unavailable units.", {
      exact: false,
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Place pre-order", exact: true }),
  ).toBeDisabled();
  await page
    .getByRole("checkbox", {
      name: "I agree to pre-order unavailable units",
      exact: true,
    })
    .check();
  await expect(
    page.getByRole("button", { name: "Place pre-order", exact: true }),
  ).toBeEnabled();
  await page.getByLabel("Quantity", { exact: true }).fill("2");
  await expect(
    page.getByRole("button", { name: "Place order", exact: true }),
  ).toBeEnabled();
});

test("disabled pre-orders stay unavailable", async ({ page }) => {
  const f = await catalog(page);
  f.state.products[0].allowPreorder = false;
  await f.signIn();
  await page.goto("/products");
  await expect(
    page.getByRole("button", { name: "Order Preorder product", exact: true }),
  ).toBeDisabled();
  await expect(page.getByText("Out of stock", { exact: true })).toBeVisible();
});

test("receipt refresh shows allocated pre-orders ready for release", async ({
  page,
}) => {
  const f = await catalog(page, false);
  const stock = {
    productId: "pre-product",
    onHand: 0,
    reserved: 0,
    available: 0,
    outstanding: 3,
    version: 1,
  };
  Object.assign(f.state, { inventory: [stock], inventoryEvents: [] });
  const order = {
    id: "ORD-allocated",
    customerId: "CUS-test",
    productId: "pre-product",
    productCode: "PRE-01",
    productName: "Preorder product",
    unitPrice: 50000,
    quantity: 3,
    total: 150000,
    status: "AwaitingStock" as "AwaitingStock" | "Confirmed",
    preorderConsent: true,
    allocatedQuantity: 0,
    outstandingQuantity: 3,
    version: 2,
    createdAt: "2026-12-03T00:00:00Z",
  };
  f.state.orders.push(order);
  await page.route("**/rest/v1/rpc/execute_lending_command", async (route) => {
    const body = route.request().postDataJSON();
    expect(body.p_action).toBe("inventory.receive");
    expect(body.p_payload).toEqual({
      productId: "pre-product",
      quantity: 10,
      version: 1,
      remarks: "PRE-RECEIPT",
    });
    Object.assign(stock, {
      onHand: 10,
      reserved: 3,
      available: 7,
      outstanding: 0,
      version: 3,
    });
    Object.assign(order, {
      status: "Confirmed",
      allocatedQuantity: 3,
      outstandingQuantity: 0,
      version: 3,
    });
    await route.fulfill({ json: { id: "pre-product" } });
  });
  await f.signIn();
  await page.goto("/orders");
  await expect(
    page.getByRole("cell", {
      name: "Order fulfillment status: Awaiting stock",
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Release", exact: true }),
  ).toHaveCount(0);
  await page
    .getByRole("combobox", { name: "Filter status", exact: true })
    .click();
  await page
    .getByRole("option", { name: "Awaiting stock", exact: true })
    .click();
  await expect(
    page.getByRole("cell", { name: "ORD-allocated", exact: true }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Inventory", exact: true }).click();
  await page.getByRole("combobox", { name: "Product", exact: true }).click();
  await page
    .getByRole("option", { name: "PRE-01 · Preorder product", exact: true })
    .click();
  await page.getByLabel("Quantity change").fill("10");
  await page
    .getByLabel("Receipt reference or adjustment reason")
    .fill("PRE-RECEIPT");
  await page
    .getByRole("button", { name: "Save stock change", exact: true })
    .click();
  await expect(page.getByText("Stock saved.", { exact: true })).toBeVisible();
  await page.getByRole("link", { name: "Manage orders", exact: true }).click();
  await expect(
    page.getByRole("cell", {
      name: "Order fulfillment status: Confirmed",
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Release", exact: true }),
  ).toBeVisible();
});

test("staff enable the versioned product preorder policy", async ({ page }) => {
  const f = await catalog(page, false);
  f.state.products[0].allowPreorder = false;
  await f.signIn();
  await page.goto("/products");
  await page
    .getByRole("button", { name: "Edit product Preorder product", exact: true })
    .click();
  const toggle = page.getByRole("switch", {
    name: "Allow pre-orders",
    exact: true,
  });
  await expect(toggle).not.toBeChecked();
  await toggle.check();
  await page.getByRole("button", { name: "Save product", exact: true }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  expect(f.commands.at(-1)).toMatchObject({
    p_action: "product.save",
    p_payload: { id: "pre-product", version: 1, allowPreorder: true },
  });
  await page.reload();
  await page
    .getByRole("button", { name: "Edit product Preorder product", exact: true })
    .click();
  await expect(
    page.getByRole("switch", { name: "Allow pre-orders", exact: true }),
  ).toBeChecked();
});

test("staff confirm zero-stock demand without enabling physical release", async ({
  page,
}) => {
  const f = await catalog(page, false);
  const order = {
    id: "ORD-confirm-pre",
    customerId: "CUS-test",
    productId: "pre-product",
    productCode: "PRE-01",
    productName: "Preorder product",
    unitPrice: 50000,
    quantity: 3,
    total: 150000,
    status: "Pending" as "Pending" | "AwaitingStock",
    preorderConsent: true,
    allocatedQuantity: 0,
    outstandingQuantity: 0,
    version: 1,
    createdAt: "2026-12-03T00:00:00Z",
  };
  f.state.orders.push(order);
  await page.route("**/rest/v1/rpc/execute_lending_command", async (route) => {
    const body = route.request().postDataJSON();
    expect(body.p_action).toBe("order.confirm");
    expect(body.p_payload).toEqual({
      id: order.id,
      version: 1,
      remarks: "Confirmed demand",
    });
    Object.assign(order, {
      status: "AwaitingStock",
      version: 2,
      outstandingQuantity: 3,
    });
    await route.fulfill({ json: { id: order.id } });
  });
  await f.signIn();
  await page.goto("/orders");
  await page
    .getByRole("button", { name: "Confirm pre-order", exact: true })
    .click();
  await page.getByLabel("Reference or reason").fill("Confirmed demand");
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Confirm pre-order", exact: true })
    .click();
  await expect(
    page.getByRole("cell", {
      name: "Order fulfillment status: Awaiting stock",
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Release", exact: true }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Cancel order", exact: true }),
  ).toBeVisible();
});

test("catalog saves remain compatible while the pre-order migration is pending", async ({
  page,
}) => {
  const f = await catalog(page, false);
  delete f.state.products[0].allowPreorder;
  await f.signIn();
  await page.goto("/products");
  await page
    .getByRole("button", { name: "Edit product Preorder product", exact: true })
    .click();
  await expect(
    page.getByRole("switch", { name: "Allow pre-orders", exact: true }),
  ).toHaveCount(0);
  await page.getByRole("button", { name: "Save product", exact: true }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  expect(f.commands.at(-1)?.p_payload).not.toHaveProperty("allowPreorder");
});
