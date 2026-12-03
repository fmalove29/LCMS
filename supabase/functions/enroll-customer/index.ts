import { createClient } from "npm:@supabase/supabase-js@2.119.2";
import { createEnrollmentHandler } from "./handler.ts";

function key(modern: string, legacy: string) {
  const keys = Deno.env.get(modern);
  return (
    (keys ? JSON.parse(keys).default : undefined) ?? Deno.env.get(legacy) ?? ""
  );
}

Deno.serve(
  createEnrollmentHandler((token) => {
    const url = Deno.env.get("SUPABASE_URL") ?? "";
    const options = {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    };
    const caller = createClient(
      url,
      key("SUPABASE_PUBLISHABLE_KEYS", "SUPABASE_ANON_KEY"),
      {
        ...options,
        global: { headers: { Authorization: `Bearer ${token}` } },
      },
    );
    // This client and its secret never enter web/mobile configuration or responses.
    const admin = createClient(
      url,
      key("SUPABASE_SECRET_KEYS", "SUPABASE_SERVICE_ROLE_KEY"),
      options,
    );
    return {
      authenticate: async () => {
        const { data, error } = await caller.auth.getUser(token);
        return !error && Boolean(data.user);
      },
      prepare: async (payload, requestId) =>
        caller.rpc("prepare_customer_enrollment", {
          p_payload: payload,
          p_request_id: requestId,
        }),
      getAccount: async (id) => {
        const { data, error } = await admin.auth.admin.getUserById(id);
        return { data: data.user, error };
      },
      createAccount: async (id, email, password) => {
        // Staff enrollment activates the email/password account without sending email.
        const { data, error } = await admin.auth.admin.createUser({
          id,
          email,
          password,
          email_confirm: true,
        });
        return { data: data.user, error };
      },
      complete: async (payload, requestId) =>
        caller.rpc("execute_lending_command", {
          p_action: "customer.enroll",
          p_payload: payload,
          p_request_id: requestId,
        }),
    };
  }),
);
