import { test, expect } from "@playwright/test";
import { useLiveFixture } from "./live-fixture";

test("staff reserves then releases order stock through reviewed server commands", async ({
  page,
}) => {
  const fixture = await useLiveFixture(page);
  const stock = {
    productId: "PRD-stock",
    onHand: 10,
    reserved: 0,
    available: 10,
    version: 1,
  };
  Object.assign(fixture.state, { inventory: [stock], inventoryEvents: [] });
  fixture.state.products.push({
    id: "PRD-stock",
    code: "STOCK-01",
    name: "Stock product",
    brandId: "b",
    categoryId: "c",
    brand: "Test",
    category: "Test",
    description: "",
    price: 50000,
    active: true,
    version: 1,
    status: "Available",
    icon: "Package",
    availableQuantity: 10,
  });
  const order = {
    id: "ORD-stock",
    customerId: fixture.state.customers[0].id,
    productId: "PRD-stock",
    productCode: "STOCK-01",
    productName: "Stock product",
    quantity: 3,
    unitPrice: 50000,
    total: 150000,
    status: "Pending" as "Pending" | "Confirmed" | "Completed",
    version: 1,
    createdAt: "2026-12-03T00:00:00Z",
  };
  fixture.state.orders.push(order);
  const commands: Record<string, unknown>[] = [];
  await page.route("**/rest/v1/rpc/execute_lending_command", async (route) => {
    const body = route.request().postDataJSON();
    commands.push(body);
    expect(body.p_request_id).toMatch(/^[a-f0-9-]{36}$/);
    expect(body.p_payload).toEqual({
      id: "ORD-stock",
      version: order.version,
      remarks: commands.length === 1 ? "Confirm pickup" : "Pickup completed",
    });
    if (body.p_action === "order.confirm") {
      order.status = "Confirmed";
      stock.reserved = 3;
      stock.available = 7;
    } else {
      expect(body.p_action).toBe("order.release");
      order.status = "Completed";
      stock.onHand = 7;
      stock.reserved = 0;
    }
    order.version++;
    await route.fulfill({ json: { id: order.id } });
  });
  await fixture.signIn();
  await page.goto("/orders");
  await page
    .getByRole("button", { name: "Confirm stock", exact: true })
    .click();
  await page.getByLabel("Reference or reason").fill("Confirm pickup");
  await page
    .getByRole("button", { name: "Confirm and reserve", exact: true })
    .click();
  await expect(
    page.getByRole("cell", {
      name: "Order fulfillment status: Confirmed",
      exact: true,
    }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Release", exact: true }).click();
  await expect(
    page.getByText("This action does not record payment or create a loan.", {
      exact: false,
    }),
  ).toBeVisible();
  await page.getByLabel("Reference or reason").fill("Pickup completed");
  await page
    .getByRole("button", { name: "Release products", exact: true })
    .click();
  await expect(
    page.getByRole("cell", {
      name: "Order fulfillment status: Completed",
      exact: true,
    }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Inventory", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Home Inventory", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("row").filter({ hasText: "Stock product" }).first(),
  ).toContainText("7");
  expect(commands).toHaveLength(2);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({
    path: test.info().outputPath("inventory-mobile.png"),
    fullPage: true,
  });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
});

test("stock receipt form submits counted quantity and record version", async ({
  page,
}) => {
  const fixture = await useLiveFixture(page);
  const stock = {
    productId: "PRD-receipt",
    onHand: 0,
    reserved: 0,
    available: 0,
    version: 1,
  };
  Object.assign(fixture.state, { inventory: [stock], inventoryEvents: [] });
  fixture.state.products.push({
    id: stock.productId,
    code: "RCV-01",
    name: "Receipt product",
    brandId: "b",
    categoryId: "c",
    brand: "Test",
    category: "Test",
    description: "",
    price: 100,
    active: true,
    version: 1,
    status: "Available",
    icon: "Package",
    availableQuantity: 0,
  });
  await page.route("**/rest/v1/rpc/execute_lending_command", async (route) => {
    const body = route.request().postDataJSON();
    expect(body.p_action).toBe("inventory.receive");
    expect(body.p_payload).toEqual({
      productId: stock.productId,
      quantity: 10,
      version: 1,
      remarks: "Opening count REF-001",
    });
    stock.onHand = 10;
    stock.available = 10;
    stock.version = 2;
    await route.fulfill({ json: { id: stock.productId } });
  });
  await fixture.signIn();
  await page.goto("/inventory");
  await page.getByRole("combobox", { name: "Product", exact: true }).click();
  await page
    .getByRole("option", { name: "RCV-01 · Receipt product", exact: true })
    .click();
  await page.getByLabel("Quantity change").fill("10");
  await page
    .getByLabel("Receipt reference or adjustment reason")
    .fill("Opening count REF-001");
  await page
    .getByRole("button", { name: "Save stock change", exact: true })
    .click();
  await expect(page.getByText("Stock saved.", { exact: true })).toBeVisible();
  await expect(
    page.getByRole("row").filter({ hasText: "Receipt product" }).first(),
  ).toContainText("10");
});
