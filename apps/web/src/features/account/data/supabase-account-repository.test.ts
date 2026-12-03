import { it, expect } from "vitest";
import { createClient } from "@supabase/supabase-js";
import { SupabaseAccountRepository } from "./supabase-account-repository";
it("reads metadata through the actual Supabase SDK and maps the response", async () => {
  let requested = "";
  const client = createClient(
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
          requested = String(input);
          return new Response(
            JSON.stringify({ name: "LendFlow", version: "0.3.0" }),
            { status: 200, headers: { "content-type": "application/json" } },
          );
        },
      },
    },
  );
  expect(await new SupabaseAccountRepository(client).identity()).toEqual({
    name: "LendFlow",
    version: "0.3.0",
  });
  expect(requested).toContain(
    "/rest/v1/application_info?select=name%2Cversion&id=eq.1",
  );
});
it("sanitizes authentication errors instead of exposing service details", async () => {
  const client = createClient(
    "https://project.supabase.co",
    "sb_publishable_test",
    {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
      global: {
        fetch: async () =>
          new Response(JSON.stringify({ msg: "private internal detail" }), {
            status: 400,
            headers: { "content-type": "application/json" },
          }),
      },
    },
  );
  await expect(
    new SupabaseAccountRepository(client).signIn(
      "demo@example.test",
      "not-a-real-password",
    ),
  ).rejects.toThrow(
    "Sign-in failed. Check your credentials and connection, then try again.",
  );
});
