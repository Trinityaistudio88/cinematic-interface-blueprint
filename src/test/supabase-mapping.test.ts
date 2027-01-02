import { describe, expect, it } from "vitest";
import { readFoundationConfig } from "@/lib/server/foundation";

// Synthetic values only. No test contacts a real account, provider or database.
// The quarantined ref is the unknown-owner project in docs/SUPABASE_MAPPING.md.
const env = {
  OMNI_APP_ORIGIN: "https://omni.example.test",
  OMNI_SUPABASE_URL: "https://sample.supabase.co",
  OMNI_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_synthetic",
  OMNI_OWNER_ID: "a1111111-1111-4111-8111-111111111111",
  OMNI_OWNER_EMAIL: "owner@example.test",
};
const quarantined = "https://kvzcwvwktqplwgdrqfhz.supabase.co";

describe("supabase project mapping guard", () => {
  it("accepts a non-quarantined synthetic project", () => {
    expect(readFoundationConfig(env)?.supabase).toBe("https://sample.supabase.co");
  });

  it("fails closed when OMNI_SUPABASE_URL is the quarantined project", () => {
    expect(readFoundationConfig({ ...env, OMNI_SUPABASE_URL: quarantined })).toBeNull();
  });

  it("fails closed when the managed SUPABASE_URL is the quarantined project", () => {
    expect(readFoundationConfig({ ...env, SUPABASE_URL: quarantined })).toBeNull();
  });
});
