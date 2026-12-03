import { expect, type Page } from "@playwright/test";
import fixture from "../fixtures/lending-workspace.json" with { type: "json" };
import type {
  CatalogReference,
  CatalogProduct,
  ProductOrder,
} from "../../apps/web/src/features/lending/domain/lending-repository";
export async function useLiveFixture(page: Page) {
  const state = {
    ...structuredClone(fixture),
    currentCustomerId: fixture.currentCustomerId as string | null,
    orders: [] as ProductOrder[],
    brands: [] as CatalogReference[],
    categories: [] as CatalogReference[],
    products: [] as CatalogProduct[],
  };
  const imageUploads = new Map<string, Buffer>();
  const uploadRequests: string[] = [];
  const commands: {
    p_action: string;
    p_payload: Record<string, unknown>;
    p_request_id: string;
  }[] = [];
  const enrollments: {
    requestId: string;
    payload: Record<string, unknown>;
    passwordSupplied: boolean;
  }[] = [];
  const enrollmentResults = new Map<string, string>();
  const catalogResults = new Map<string, { signature: string; id: string }>();
  const user = {
    id: "00000000-0000-4000-8000-000000000001",
    email: "owner@integration.invalid",
    aud: "authenticated",
    created_at: "2026-01-01T00:00:00Z",
  };
  const token = `e30.${Buffer.from(JSON.stringify({ sub: user.id, exp: 4102444800 })).toString("base64url")}.fixture`;
  await page.route(/https:\/\/[^/]+\.supabase\.co\/.*/, async (route) => {
    const path = new URL(route.request().url()).pathname;
    if (path.endsWith("/auth/v1/token"))
      return route.fulfill({
        json: {
          access_token: token,
          refresh_token: "fixture-refresh",
          expires_in: 3600,
          expires_at: 4102444800,
          token_type: "bearer",
          user,
        },
      });
    if (path.endsWith("/auth/v1/user")) return route.fulfill({ json: user });
    if (path.endsWith("/auth/v1/logout")) return route.fulfill({ status: 204 });
    if (path.includes("/rest/v1/application_info"))
      return route.fulfill({ json: { name: "LendFlow", version: "test" } });
    if (path === "/storage/v1/object/sign/product-images") {
      const body = route.request().postDataJSON();
      return route.fulfill({
        json: body.paths.map((name: string) =>
          imageUploads.has(name)
            ? {
                path: name,
                signedURL: `/object/sign/product-images/${name}?token=synthetic`,
              }
            : { path: name, error: "Not found" },
        ),
      });
    }
    if (path.startsWith("/storage/v1/object/sign/product-images/")) {
      const name = decodeURIComponent(
        path.slice("/storage/v1/object/sign/product-images/".length),
      );
      const image = imageUploads.get(name);
      return image
        ? route.fulfill({ body: image, contentType: "image/png" })
        : route.fulfill({ status: 404 });
    }
    if (path.startsWith("/storage/v1/object/product-images/")) {
      const name = decodeURIComponent(
        path.slice("/storage/v1/object/product-images/".length),
      );
      if (route.request().method() === "POST") {
        uploadRequests.push(name);
        if (!state.isStaff)
          return route.fulfill({
            status: 403,
            json: { statusCode: "403", error: "Forbidden", message: "Denied" },
          });
        if (imageUploads.has(name))
          return route.fulfill({
            status: 409,
            json: {
              statusCode: "409",
              error: "Duplicate",
              message: "Already exists",
            },
          });
        imageUploads.set(name, route.request().postDataBuffer()!);
        return route.fulfill({ json: { Key: `product-images/${name}` } });
      }
      const image = imageUploads.get(name);
      return image
        ? route.fulfill({ body: image, contentType: "image/png" })
        : route.fulfill({ status: 404 });
    }
    if (path.endsWith("/rest/v1/rpc/lending_workspace"))
      return route.fulfill({ json: state });
    if (path.endsWith("/functions/v1/enroll-customer")) {
      const body = route.request().postDataJSON();
      enrollments.push({
        requestId: body.requestId,
        payload: body.payload,
        passwordSupplied:
          typeof body.password === "string" && body.password.length >= 6,
      });
      let id = enrollmentResults.get(body.requestId);
      if (!id) {
        id = "CUS-saved";
        const p = body.payload;
        state.customers.push({
          ...state.customers[0],
          ...p,
          id,
          name: `${p.firstName} ${p.lastName}`,
          authUserId: "90000000-0000-4000-8000-000000000009",
          version: 1,
        });
        enrollmentResults.set(body.requestId, id);
      }
      return route.fulfill({ json: { id } });
    }
    if (path.endsWith("/rest/v1/rpc/execute_lending_command")) {
      const body = route.request().postDataJSON();
      commands.push(body);
      expect(body.p_request_id).toMatch(/^[0-9a-f-]{36}$/);
      const p = body.p_payload;
      let id = String(p.id ?? "saved-record");
      if (
        ["brand.save", "category.save", "product.save"].includes(body.p_action)
      ) {
        const signature = JSON.stringify([body.p_action, p]);
        const previous = catalogResults.get(body.p_request_id);
        if (previous)
          return route.fulfill(
            previous.signature === signature
              ? { json: { id: previous.id } }
              : {
                  status: 400,
                  json: {
                    code: "22023",
                    message: "Request key was reused with different input.",
                  },
                },
          );
        if (body.p_action === "product.save") {
          const old = state.products.find((product) => product.id === p.id);
          if (old && old.version !== p.version)
            return route.fulfill({
              status: 409,
              json: { code: "40001", message: "Stale product" },
            });
          if (
            state.products.some(
              (product) =>
                product.id !== p.id &&
                product.code === p.code.trim().toUpperCase(),
            )
          )
            return route.fulfill({
              status: 409,
              json: { code: "23505", message: "Duplicate code" },
            });
          const brand = state.brands.find((row) => row.id === p.brandId)!;
          const category = state.categories.find(
            (row) => row.id === p.categoryId,
          )!;
          if (p.active && (!brand?.active || !category?.active))
            return route.fulfill({
              status: 400,
              json: {
                code: "22023",
                message:
                  "Active products require an active brand and category.",
              },
            });
          id = p.id ?? `PRD-saved-${state.products.length + 1}`;
          const product = {
            ...p,
            id,
            code: p.code.trim().toUpperCase(),
            name: p.name.trim(),
            brand: brand.name,
            category: category.name,
            icon: "Package",
            status: p.active ? "Available" : "Unavailable",
            version: old ? old.version + 1 : 1,
          };
          state.products = [
            ...state.products.filter((row) => row.id !== id),
            product,
          ];
        } else {
          const isBrand = body.p_action === "brand.save";
          const rows = isBrand ? state.brands : state.categories;
          const old = rows.find((row) => row.id === p.id);
          if (old && old.version !== p.version)
            return route.fulfill({
              status: 409,
              json: { code: "40001", message: "Stale reference" },
            });
          if (
            rows.some(
              (row) =>
                row.id !== p.id &&
                row.name.toLowerCase() === p.name.trim().toLowerCase(),
            )
          )
            return route.fulfill({
              status: 409,
              json: { code: "23505", message: "Duplicate reference" },
            });
          if (
            !p.active &&
            state.products.some(
              (product) =>
                product.active &&
                (isBrand ? product.brandId : product.categoryId) === p.id,
            )
          )
            return route.fulfill({
              status: 400,
              json: {
                code: "22023",
                message: `Deactivate or reassign active products before making this ${isBrand ? "brand" : "category"} inactive.`,
              },
            });
          id = p.id ?? `${isBrand ? "BRD" : "CAT"}-saved-${rows.length + 1}`;
          const record = {
            ...p,
            id,
            name: p.name.trim(),
            version: old ? old.version + 1 : 1,
          };
          const values = [...rows.filter((row) => row.id !== id), record];
          if (isBrand) state.brands = values;
          else state.categories = values;
          state.products = state.products.map((product) => ({
            ...product,
            brand: state.brands.find((row) => row.id === product.brandId)!.name,
            category: state.categories.find(
              (row) => row.id === product.categoryId,
            )!.name,
          }));
        }
        catalogResults.set(body.p_request_id, { signature, id });
      } else if (body.p_action === "customer.save") {
        id = p.id ?? "CUS-saved";
        state.customers.push({
          ...state.customers[0],
          ...p,
          id,
          name: `${p.firstName} ${p.lastName}`,
          authUserId: p.authUserId || null,
          version: 1,
        });
      } else if (body.p_action === "plan.save") {
        id = p.id ?? "PLAN-saved";
        const row = {
          ...state.plans[0],
          ...p,
          id,
          installments: p.termDays,
          version: 1,
        };
        state.plans = state.plans.filter((plan) => plan.id !== id);
        state.plans.push(row);
      } else if (body.p_action === "loan.save") {
        id = "LN-saved";
        state.loans.push({
          ...state.loans[0],
          ...p,
          id,
          approvalStatus: "Open",
          loanStatus: null as unknown as string,
          releaseDate: null as unknown as string,
          version: 1,
          schedule: state.loans[0].schedule.map((s) => ({
            ...s,
            id: `${id}-${s.number}`,
          })),
        });
      } else if (
        body.p_action === "payment.post" ||
        body.p_action === "payment.reverse"
      ) {
        const payment = state.payments.find((payment) => payment.id === p.id)!;
        payment.status =
          body.p_action === "payment.post" ? "Posted" : "Reversed";
        payment.version++;
      } else throw new Error(`Unstubbed command ${body.p_action}`);
      return route.fulfill({ json: { id } });
    }
    throw new Error(`Unexpected Supabase request ${path}`);
  });
  async function signIn() {
    await page.goto("/account");
    await page.getByLabel("Email address").fill(user.email);
    await page
      .locator('input[autocomplete="current-password"]')
      .fill("SyntheticFixtureOnly123!");
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await expect(page.getByText(`Signed in as ${user.email}`)).toBeVisible();
  }
  return { state, commands, enrollments, signIn, imageUploads, uploadRequests };
}
