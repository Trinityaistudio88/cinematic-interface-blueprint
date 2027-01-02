import { describe, expect, it } from "vitest";
import {
  classifyIntake,
  inspectProductManifest,
  type ProductManifest,
} from "@/lib/contracts/product-intake";
const candidate: ProductManifest = {
  schemaVersion: 1,
  productId: "example-product",
  displayName: "Example",
  repository: "example/product",
  commit: "a".repeat(40),
  offerVersion: "offer-v1",
  locales: ["en", "es"],
  editions: [{ id: "starter", amountMinor: 1900, currency: "USD", billing: "one-time" }],
};
const inspect = (v: unknown) => inspectProductManifest(JSON.stringify(v));
describe("Product intake stays non-executable", () => {
  it("only creates a candidate, even with valid price and SHA", () => {
    const r = inspect(candidate);
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.draft.state).toBe("candidate");
      expect(r.draft.canCharge).toBe(false);
      expect(r.draft.canPublish).toBe(false);
      expect(r.draft.blockers).toHaveLength(8);
    }
  });
  it("keeps unresolved prices blocked", () => {
    const r = inspect({
      ...candidate,
      editions: [{ ...candidate.editions[0]!, amountMinor: null }],
    });
    expect(r.ok && r.draft.blockers[0]).toContain("unresolved");
  });
  it.each([0, -1, 1.5, "1900", 100_000_001])("rejects invalid minor units %s", (amountMinor) => {
    expect(
      inspect({ ...candidate, editions: [{ ...candidate.editions[0]!, amountMinor }] }).ok,
    ).toBe(false);
  });
  it("rejects extra fields, forged authorization, credentials and duplicate editions", () => {
    expect(inspect({ ...candidate, canPublish: true }).ok).toBe(false);
    expect(inspect({ ...candidate, token: "secret" }).ok).toBe(false);
    expect(
      inspect({ ...candidate, editions: [candidate.editions[0], candidate.editions[0]] }).ok,
    ).toBe(false);
    expect(inspect({ ...candidate, repository: "https://example.com/repo" }).ok).toBe(false);
    expect(inspect({ ...candidate, commit: "main" }).ok).toBe(false);
    expect(inspect({ ...candidate, locales: ["en", "en"] }).ok).toBe(false);
  });
  it("bounds raw input and safely rejects malformed input", () => {
    expect(inspectProductManifest("x".repeat(16385)).ok).toBe(false);
    expect(inspectProductManifest("{").ok).toBe(false);
  });
  it("distinguishes new, duplicate, revision and conflicting identity", () => {
    expect(classifyIntake(candidate, [])).toBe("new");
    expect(classifyIntake({ ...candidate, repository: "Example/Product" }, [candidate])).toBe(
      "duplicate",
    );
    expect(classifyIntake({ ...candidate, commit: "b".repeat(40) }, [candidate])).toBe("revision");
    expect(classifyIntake({ ...candidate, productId: "another-product" }, [candidate])).toBe(
      "conflict",
    );
    expect(classifyIntake({ ...candidate, repository: "another/product" }, [candidate])).toBe(
      "conflict",
    );
    expect(classifyIntake({ ...candidate, displayName: "Changed" }, [candidate])).toBe("conflict");
    expect(
      classifyIntake(
        {
          ...candidate,
          commit: "b".repeat(40),
          editions: [{ ...candidate.editions[0]!, amountMinor: 2900 }],
        },
        [candidate],
      ),
    ).toBe("conflict");
    expect(
      classifyIntake(
        {
          ...candidate,
          commit: "b".repeat(40),
          offerVersion: "offer-v2",
          editions: [{ ...candidate.editions[0]!, amountMinor: 2900 }],
        },
        [candidate],
      ),
    ).toBe("revision");
  });
});
