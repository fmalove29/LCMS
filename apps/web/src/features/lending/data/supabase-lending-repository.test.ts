import { it, expect } from "vitest";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "../../../core/supabase/database.types";
import snapshot from "../../../../../../tests/fixtures/lending-workspace.json";
import {
  SupabaseLendingRepository,
  decodeWorkspace,
} from "./supabase-lending-repository";
const token = `e30.${btoa(JSON.stringify({ sub: "00000000-0000-4000-8000-000000000002", exp: 4102444800 }))}.test`;
it("requires catalog arrays and preserves product references, prices and versions", () => {
  const brand = {
    id: "BRD-test",
    name: "Test brand",
    description: "",
    active: true,
    version: 2,
  };
  const category = { ...brand, id: "CAT-test", name: "Test category" };
  const product = {
    id: "PRD-test",
    code: "TEST-01",
    name: "Test product",
    brandId: brand.id,
    categoryId: category.id,
    brand: brand.name,
    category: category.name,
    price: 12345,
    description: "",
    active: true,
    version: 3,
    status: "Available",
    icon: "Package",
  };
  const result = decodeWorkspace({
    ...snapshot,
    brands: [brand],
    categories: [category],
    products: [product],
  });
  expect(result.products[0]).toEqual(product);
  expect(result.brands[0].version).toBe(2);
  expect(() => decodeWorkspace({ ...snapshot, brands: undefined })).toThrow(
    "Invalid workspace response.",
  );
});

it.each([
  "brand.save",
  "category.save",
  "product.save",
  "order.place",
] as const)(
  "sends %s through the guarded command with the record version and request UUID",
  async (action) => {
    let request: { url: string; body: unknown } | undefined;
    const client = createClient<Database>(
      "https://project.supabase.co",
      "sb_publishable_test",
      {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
          detectSessionInUrl: false,
        },
        global: {
          fetch: async (input, init) => {
            request = {
              url: String(input),
              body: JSON.parse(String(init?.body)),
            };
            return new Response(JSON.stringify({ id: "saved-record" }), {
              headers: { "content-type": "application/json" },
            });
          },
        },
      },
    );
    const payload = { id: "saved-record", version: 3, name: "Updated name" };
    const requestId = "00000000-0000-4000-8000-000000000001";
    await expect(
      new SupabaseLendingRepository(client).execute(action, payload, requestId),
    ).resolves.toEqual({ id: "saved-record" });
    expect(request).toEqual({
      url: "https://project.supabase.co/rest/v1/rpc/execute_lending_command",
      body: { p_action: action, p_payload: payload, p_request_id: requestId },
    });
  },
);
it("reads the authorized snapshot through the SDK without adding fixtures", async () => {
  const urls: string[] = [];
  const client = createClient<Database>(
    "https://project.supabase.co",
    "sb_publishable_test",
    {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
      global: {
        fetch: async (input) => {
          const url = String(input);
          urls.push(url);
          return new Response(
            JSON.stringify(
              url.includes("/auth/")
                ? {
                    id: "00000000-0000-4000-8000-000000000002",
                    email: "customer@integration.invalid",
                    aud: "authenticated",
                    created_at: "2026-01-01T00:00:00Z",
                  }
                : snapshot,
            ),
            { status: 200, headers: { "content-type": "application/json" } },
          );
        },
      },
    },
  );
  await client.auth.setSession({
    access_token: token,
    refresh_token: "test-refresh",
  });
  const data = await new SupabaseLendingRepository(client).load();
  expect(data.customers).toHaveLength(1);
  expect(data.customers[0].name).toBe("Integration Customer");
  expect(data.loans[0].schedule).toHaveLength(45);
  expect(
    urls.some((url) => url.endsWith("/rest/v1/rpc/lending_workspace")),
  ).toBe(true);
});
it("passes the request key to the guarded RPC and keeps permission failures safe", async () => {
  let body: unknown;
  const client = createClient<Database>(
    "https://project.supabase.co",
    "sb_publishable_test",
    {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
      global: {
        fetch: async (_input, init) => {
          body = JSON.parse(String(init?.body));
          return new Response(
            JSON.stringify({
              code: "42501",
              message: "private internal detail",
            }),
            { status: 403, headers: { "content-type": "application/json" } },
          );
        },
      },
    },
  );
  await expect(
    new SupabaseLendingRepository(client).execute(
      "payment.post",
      { id: "payment", version: 1 },
      "00000000-0000-4000-8000-000000000001",
    ),
  ).rejects.toThrow("You do not have permission for this action.");
  expect(body).toEqual({
    p_action: "payment.post",
    p_payload: { id: "payment", version: 1 },
    p_request_id: "00000000-0000-4000-8000-000000000001",
  });
});
it("does not replace empty or malformed live data with mock customers", () => {
  const empty = decodeWorkspace({
    ...snapshot,
    customers: [],
    loans: [],
    payments: [],
  });
  expect(empty.customers).toEqual([]);
  expect(() => decodeWorkspace({ asOf: "2026-11-24" })).toThrow(
    "Invalid workspace response.",
  );
});

it("enrolls through the Edge Function with a stable key and keeps the staff session", async () => {
  const calls: { url: string; body: unknown; authorization: string | null }[] =
    [];
  const client = createClient<Database>(
    "https://project.supabase.co",
    "sb_publishable_test",
    {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
      global: {
        fetch: async (input, init) => {
          const url = String(input);
          if (url.includes("/functions/"))
            calls.push({
              url,
              body: JSON.parse(String(init?.body)),
              authorization: new Headers(init?.headers).get("Authorization"),
            });
          return new Response(
            JSON.stringify(
              url.includes("/auth/")
                ? {
                    id: "00000000-0000-4000-8000-000000000002",
                    email: "staff@integration.invalid",
                  }
                : { id: "CUS-new" },
            ),
            { headers: { "content-type": "application/json" } },
          );
        },
      },
    },
  );
  await client.auth.setSession({
    access_token: token,
    refresh_token: "test-refresh",
  });
  const repository = new SupabaseLendingRepository(client);
  const requestId = "00000000-0000-4000-8000-000000000001";
  await expect(
    repository.execute(
      "customer.enroll",
      {
        email: "customer@integration.invalid",
        initialPassword: "SyntheticOnly123!",
      },
      requestId,
    ),
  ).resolves.toEqual({ id: "CUS-new" });
  expect(calls).toEqual([
    {
      url: "https://project.supabase.co/functions/v1/enroll-customer",
      body: {
        requestId,
        payload: { email: "customer@integration.invalid" },
        password: "SyntheticOnly123!",
      },
      authorization: `Bearer ${token}`,
    },
  ]);
  expect((await client.auth.getSession()).data.session?.access_token).toBe(
    token,
  );
});

const photoActor = "00000000-0000-4000-8000-000000000002";
const photoRequest = "00000000-0000-4000-8000-000000000011";
const photoPath = `${photoActor}/${photoRequest}.png`;
function photoClient(fetcher: typeof fetch) {
  return createClient<Database>(
    "https://project.supabase.co",
    "sb_publishable_test",
    {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
      global: { fetch: fetcher },
    },
  );
}
const photoUser = {
  id: photoActor,
  email: "staff@integration.invalid",
  aud: "authenticated",
  created_at: "2026-01-01T00:00:00Z",
};
const jsonResponse = (value: unknown, status = 200) =>
  new Response(JSON.stringify(value), {
    status,
    headers: { "content-type": "application/json" },
  });

it("uploads to an immutable actor-scoped path and verifies an ambiguous retry by exact bytes", async () => {
  const bytes = new Uint8Array([137, 80, 78, 71]);
  const uploads: string[] = [];
  const client = photoClient(async (input, init) => {
    const url = String(input);
    if (url.includes("/auth/")) return jsonResponse(photoUser);
    if (init?.method === "POST") {
      uploads.push(url);
      expect(new Headers(init.headers).get("x-upsert")).toBe("false");
      expect(new Headers(init.headers).get("content-type")).toBe("image/png");
      expect(Array.from(init.body as Uint8Array)).toEqual(Array.from(bytes));
      return uploads.length === 1
        ? jsonResponse({ Key: `product-images/${photoPath}` })
        : jsonResponse(
            {
              statusCode: "409",
              error: "Duplicate",
              message: "Already exists",
            },
            409,
          );
    }
    return new Response(bytes, { headers: { "content-type": "image/png" } });
  });
  await client.auth.setSession({
    access_token: token,
    refresh_token: "test-refresh",
  });
  const repository = new SupabaseLendingRepository(client);
  const image = { bytes: bytes.buffer, contentType: "image/png" };
  await expect(
    repository.uploadProductImage(image, photoRequest),
  ).resolves.toBe(photoPath);
  await expect(
    repository.uploadProductImage(image, photoRequest),
  ).resolves.toBe(photoPath);
  expect(uploads).toEqual(
    Array(2).fill(
      `https://project.supabase.co/storage/v1/object/product-images/${photoPath}`,
    ),
  );
});

it("rejects invalid/oversized image uploads before sending bytes", async () => {
  const client = photoClient(async () => {
    throw new Error("Unexpected network request");
  });
  const repository = new SupabaseLendingRepository(client);
  for (const image of [
    { bytes: new ArrayBuffer(4), contentType: "image/svg+xml" },
    { bytes: new ArrayBuffer(0), contentType: "image/png" },
    { bytes: new ArrayBuffer(5 * 1024 * 1024 + 1), contentType: "image/jpeg" },
  ])
    await expect(
      repository.uploadProductImage(image, photoRequest),
    ).rejects.toThrow("Choose a JPG, PNG or WebP image up to 5 MB.");
});

it("signs only saved product image paths and keeps an unavailable image from blocking records", async () => {
  const requests: unknown[] = [];
  const client = photoClient(async (input, init) => {
    const url = String(input);
    if (url.includes("/auth/")) return jsonResponse(photoUser);
    if (url.includes("/object/sign/")) {
      requests.push(JSON.parse(String(init?.body)));
      return jsonResponse([
        {
          path: photoPath,
          signedURL: `/object/sign/product-images/${photoPath}?token=synthetic`,
        },
        { path: "missing.png", error: "Not found" },
      ]);
    }
    return jsonResponse({
      ...snapshot,
      products: [
        { id: "photo", imagePath: photoPath },
        { id: "missing", imagePath: "missing.png" },
      ],
    });
  });
  await client.auth.setSession({
    access_token: token,
    refresh_token: "test-refresh",
  });
  const workspace = await new SupabaseLendingRepository(client).load();
  expect(requests).toEqual([
    { paths: [photoPath, "missing.png"], expiresIn: 3600 },
  ]);
  expect(workspace.products[0].imageUrl).toContain(
    `/product-images/${photoPath}?token=synthetic`,
  );
  expect(workspace.products[1].imageUrl).toBeNull();
  expect(workspace.loans).toHaveLength(1);
});
