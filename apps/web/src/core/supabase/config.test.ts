import { describe, it, expect } from "vitest";
import { parseSupabaseConfig } from "./config";
describe("public Supabase configuration", () => {
  it("allows the offline studio without credentials", () =>
    expect(parseSupabaseConfig()).toBeNull());
  it("rejects incomplete, insecure and privileged configuration", () => {
    for (const [url, key] of [
      ["https://project.supabase.co", ""],
      ["http://project.supabase.co", "sb_publishable_test"],
      ["https://project.supabase.co", "sb_secret_test"],
      ["https://project.supabase.co/rest/v1", "sb_publishable_test"],
    ])
      expect(() => parseSupabaseConfig(url, key)).toThrow();
  });
  it("normalizes the configured project origin", () =>
    expect(
      parseSupabaseConfig(
        "https://project.supabase.co/",
        "sb_publishable_test",
      ),
    ).toEqual({
      url: "https://project.supabase.co",
      publishableKey: "sb_publishable_test",
    }));
});
