type Result = { data: unknown; error: { code?: string } | null };
export type EnrollmentServices = {
  authenticate: () => Promise<boolean>;
  prepare: (
    payload: Record<string, unknown>,
    requestId: string,
  ) => Promise<Result>;
  getAccount: (id: string) => Promise<Result>;
  createAccount: (
    id: string,
    email: string,
    password: string,
  ) => Promise<Result>;
  complete: (
    payload: Record<string, unknown>,
    requestId: string,
  ) => Promise<Result>;
};

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const uuid =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const fields = [
  "firstName",
  "lastName",
  "email",
  "mobile",
  "address",
  "creditLimit",
  "accountStatus",
];
const record = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === "object" && !Array.isArray(value);

function response(status: number, body: Record<string, unknown>) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...cors,
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
    },
  });
}

function databaseError(code?: string) {
  if (code === "42501") return response(403, { code: "forbidden" });
  if (code === "22023") return response(409, { code: "request_conflict" });
  return response(503, { code: "enrollment_unavailable" });
}

// The handler never logs request bodies, passwords, Auth responses or customer details.
export function createEnrollmentHandler(
  servicesFor: (token: string) => EnrollmentServices,
) {
  return async (request: Request): Promise<Response> => {
    if (request.method === "OPTIONS")
      return new Response(null, { status: 204, headers: cors });
    if (request.method !== "POST")
      return response(405, { code: "method_not_allowed" });
    const token = request.headers
      .get("Authorization")
      ?.match(/^Bearer ([^\s]+)$/i)?.[1];
    if (!token) return response(401, { code: "unauthorized" });
    try {
      const services = servicesFor(token);
      if (!(await services.authenticate()))
        return response(401, { code: "unauthorized" });
      const text = await request.text();
      if (text.length > 16384) return response(413, { code: "invalid_input" });
      let body: unknown;
      try {
        body = JSON.parse(text);
      } catch {
        return response(400, { code: "invalid_input" });
      }
      if (
        !record(body) ||
        typeof body.requestId !== "string" ||
        !uuid.test(body.requestId) ||
        typeof body.password !== "string" ||
        body.password.length < 6 ||
        body.password.length > 128 ||
        !record(body.payload) ||
        Object.keys(body).some(
          (key) => !["requestId", "payload", "password"].includes(key),
        ) ||
        Object.keys(body.payload).some((key) => !fields.includes(key))
      ) {
        return response(400, { code: "invalid_input" });
      }
      const input = body.payload;
      for (const [key, max, required] of [
        ["firstName", 100, true],
        ["lastName", 100, true],
        ["email", 254, true],
        ["mobile", 40, false],
        ["address", 1000, false],
      ] as const) {
        if (
          (required || input[key] !== undefined) &&
          (typeof input[key] !== "string" ||
            (input[key] as string).length > max ||
            (required && !(input[key] as string).trim()))
        ) {
          return response(400, { code: "invalid_input" });
        }
      }
      const email = (input.email as string).trim().toLowerCase();
      if (
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
        !Number.isSafeInteger(input.creditLimit) ||
        (input.creditLimit as number) < 0 ||
        (input.creditLimit as number) > 1_000_000_000_000 ||
        !["Active", "Disabled"].includes(
          String(input.accountStatus ?? "Active"),
        )
      ) {
        return response(400, { code: "invalid_input" });
      }
      const payload = {
        firstName: (input.firstName as string).trim(),
        lastName: (input.lastName as string).trim(),
        email,
        mobile: String(input.mobile ?? "").trim(),
        address: String(input.address ?? "").trim(),
        creditLimit: input.creditLimit,
        accountStatus: input.accountStatus ?? "Active",
      };
      // This guarded RPC checks private.staff_members BEFORE any admin Auth operation.
      const prepared = await services.prepare(payload, body.requestId);
      if (prepared.error) return databaseError(prepared.error.code);
      if (
        !record(prepared.data) ||
        typeof prepared.data.authUserId !== "string" ||
        !uuid.test(prepared.data.authUserId)
      ) {
        return response(502, { code: "enrollment_unavailable" });
      }
      const authUserId = prepared.data.authUserId;
      let account = await services.getAccount(authUserId);
      if (account.error && account.error.code !== "user_not_found") {
        return response(503, { code: "enrollment_unavailable" });
      }
      if (!account.data) {
        const created = await services.createAccount(
          authUserId,
          email,
          body.password,
        );
        if (created.error) {
          // A concurrent retry may have created this exact reserved account already.
          account = await services.getAccount(authUserId);
          if (!account.data) {
            if (
              created.error.code === "email_exists" ||
              created.error.code === "email_address_not_authorized" ||
              created.error.code === "user_already_exists"
            )
              return response(409, { code: "email_exists" });
            if (created.error.code === "weak_password")
              return response(400, { code: "weak_password" });
            return response(503, { code: "enrollment_unavailable" });
          }
        } else account = created;
      }
      if (
        !record(account.data) ||
        account.data.id !== authUserId ||
        typeof account.data.email !== "string" ||
        account.data.email.toLowerCase() !== email
      ) {
        return response(409, { code: "request_conflict" });
      }
      const committed = await services.complete(payload, body.requestId);
      if (committed.error)
        return response(committed.error.code === "42501" ? 403 : 503, {
          code:
            committed.error.code === "42501"
              ? "forbidden"
              : "enrollment_incomplete",
        });
      if (!record(committed.data) || typeof committed.data.id !== "string")
        return response(502, { code: "enrollment_incomplete" });
      return response(200, { id: committed.data.id });
    } catch {
      return response(503, { code: "enrollment_unavailable" });
    }
  };
}
