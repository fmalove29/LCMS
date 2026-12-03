// @vitest-environment node
import { describe, it, expect, vi } from "vitest";
import { createEnrollmentHandler, type EnrollmentServices } from "./handler";

const requestId = "00000000-0000-4000-8000-000000000001";
const authUserId = "00000000-0000-4000-8000-000000000002";
const payload = {
  firstName: "Test",
  lastName: "Customer",
  email: "customer@integration.invalid",
  mobile: "",
  address: "",
  creditLimit: 0,
  accountStatus: "Active",
};
const password = "Abc12!";
function setup() {
  let account: unknown = null;
  const services: EnrollmentServices = {
    authenticate: vi.fn(async () => true),
    prepare: vi.fn(async () => ({ data: { authUserId }, error: null })),
    getAccount: vi.fn(async () => ({
      data: account,
      error: account ? null : { code: "user_not_found" },
    })),
    createAccount: vi.fn(async () => {
      account = { id: authUserId, email: payload.email };
      return { data: account, error: null };
    }),
    complete: vi.fn(async () => ({ data: { id: "CUS-test" }, error: null })),
  };
  const handler = createEnrollmentHandler(() => services);
  const request = (
    body: unknown = { requestId, payload, password },
    authenticated = true,
  ) =>
    handler(
      new Request("https://example.invalid/enroll-customer", {
        method: "POST",
        headers: authenticated
          ? { Authorization: "Bearer synthetic-token" }
          : {},
        body: JSON.stringify(body),
      }),
    );
  return {
    services,
    request,
    setAccount: (value: unknown) => {
      account = value;
    },
  };
}

describe("server-side customer enrollment", () => {
  it("rejects unauthenticated and non-staff callers before any Auth admin operation", async () => {
    const { services, request } = setup();
    expect((await request(undefined, false)).status).toBe(401);
    expect(services.authenticate).not.toHaveBeenCalled();
    vi.mocked(services.prepare).mockResolvedValue({
      data: null,
      error: { code: "42501" },
    });
    expect((await request()).status).toBe(403);
    expect(services.getAccount).not.toHaveBeenCalled();
    expect(services.createAccount).not.toHaveBeenCalled();
  });
  it("creates and commits one account across repeated requests, without sending passwords to SQL", async () => {
    const { services, request } = setup();
    expect(await (await request()).json()).toEqual({ id: "CUS-test" });
    expect(await (await request()).json()).toEqual({ id: "CUS-test" });
    expect(services.createAccount).toHaveBeenCalledTimes(1);
    expect(services.createAccount).toHaveBeenCalledWith(
      authUserId,
      payload.email,
      password,
    );
    expect(services.prepare).toHaveBeenCalledWith(payload, requestId);
    expect(services.complete).toHaveBeenCalledWith(payload, requestId);
    expect(
      JSON.stringify(vi.mocked(services.prepare).mock.calls),
    ).not.toContain(password);
    expect(
      JSON.stringify(vi.mocked(services.complete).mock.calls),
    ).not.toContain(password);
  });
  it("recovers after a failed commit without resetting the customer's password", async () => {
    const { services, request } = setup();
    vi.mocked(services.complete).mockResolvedValueOnce({
      data: null,
      error: { code: "08006" },
    });
    const failed = await request();
    expect(failed.status).toBe(503);
    expect(await failed.json()).toEqual({ code: "enrollment_incomplete" });
    expect((await request()).status).toBe(200);
    expect(services.createAccount).toHaveBeenCalledTimes(1);
  });
  it("does not link an existing email account or leak raw errors", async () => {
    const { services, request } = setup();
    vi.mocked(services.createAccount).mockResolvedValue({
      data: null,
      error: { code: "email_exists" },
    });
    const response = await request();
    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({ code: "email_exists" });
    expect(services.complete).not.toHaveBeenCalled();
  });
  it("recovers a concurrent account creation for the same reserved UUID", async () => {
    const { services, request } = setup();
    vi.mocked(services.createAccount).mockResolvedValue({
      data: null,
      error: { code: "user_already_exists" },
    });
    vi.mocked(services.getAccount)
      .mockResolvedValueOnce({ data: null, error: { code: "user_not_found" } })
      .mockResolvedValue({
        data: { id: authUserId, email: payload.email },
        error: null,
      });
    expect((await request()).status).toBe(200);
  });
  it("rejects invalid details, forged linkage, role metadata and short passwords", async () => {
    const { services, request } = setup();
    for (const body of [
      { requestId, payload, password: "short" },
      { requestId, payload: { ...payload, email: "invalid" }, password },
      { requestId, payload: { ...payload, creditLimit: -1 }, password },
      { requestId, payload: { ...payload, authUserId }, password },
      { requestId, payload: { ...payload, role: "owner" }, password },
    ])
      expect((await request(body)).status).toBe(400);
    expect(services.prepare).not.toHaveBeenCalled();
    expect(services.createAccount).not.toHaveBeenCalled();
  });
  it("does not retry account creation when the Auth lookup is unavailable", async () => {
    const { services, request } = setup();
    vi.mocked(services.getAccount).mockResolvedValue({
      data: null,
      error: { code: "unexpected_failure" },
    });
    expect((await request()).status).toBe(503);
    expect(services.createAccount).not.toHaveBeenCalled();
  });
});
