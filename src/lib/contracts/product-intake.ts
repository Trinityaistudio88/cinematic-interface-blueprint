import { z } from "zod";

/** Local, non-executable product intake. It never grants release or payment authority. */
const id = z.string().regex(/^[a-z][a-z0-9-]{1,62}$/);
const repository = z
  .string()
  .max(150)
  .regex(/^[A-Za-z0-9-]+\/[A-Za-z0-9_.-]+$/);
const edition = z.strictObject({
  id,
  amountMinor: z.number().int().positive().max(100_000_000).nullable(),
  currency: z.literal("USD"),
  billing: z.enum(["one-time", "monthly", "annual"]),
});
export const productManifest = z
  .strictObject({
    schemaVersion: z.literal(1),
    productId: id,
    displayName: z.string().trim().min(1).max(100),
    repository,
    commit: z.string().regex(/^[a-f0-9]{40}$/),
    offerVersion: z.string().regex(/^[a-z0-9][a-z0-9-]{1,79}$/),
    locales: z
      .array(z.enum(["en", "es"]))
      .min(1)
      .max(2),
    editions: z.array(edition).min(1).max(20),
  })
  .superRefine((value, ctx) => {
    if (new Set(value.editions.map((e) => e.id)).size !== value.editions.length)
      ctx.addIssue({ code: "custom", path: ["editions"], message: "Edition IDs must be unique." });
    if (new Set(value.locales).size !== value.locales.length)
      ctx.addIssue({ code: "custom", path: ["locales"], message: "Locales must be unique." });
  });
export type ProductManifest = z.infer<typeof productManifest>;
export const LAUNCH_GATES = [
  "Repository and exact release verified",
  "Offer and entitlement contract approved",
  "Staging build and security tests passed",
  "Checkout and license delivery verified in sandbox",
  "Refund, retry, and reconciliation verified",
  "Approved funnel, claims, and customer journey",
  "Independent release certification",
  "Owner authorization for live publication",
] as const;

export type IntakeResult =
  | { ok: false; errors: string[] }
  | {
      ok: true;
      draft: {
        manifest: ProductManifest;
        state: "candidate";
        canPublish: false;
        canCharge: false;
        blockers: string[];
      };
    };

/** Do not echo unknown keys or untrusted values in validation errors. No repository access is inferred. */
export function inspectProductManifest(raw: string): IntakeResult {
  if (raw.length > 16_384) return { ok: false, errors: ["Manifest exceeds the 16 KB limit."] };
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { ok: false, errors: ["Enter a valid JSON object."] };
  }
  const result = productManifest.safeParse(parsed);
  if (!result.success)
    return {
      ok: false,
      errors: [
        "Manifest does not match v1: check the documented fields, unique IDs, repository, full commit SHA, USD integer minor amounts or null, billing and locales. Extra fields are not allowed.",
      ],
    };
  const blockers: string[] = [...LAUNCH_GATES];
  if (result.data.editions.some((e) => e.amountMinor === null))
    blockers.unshift("One or more edition prices are unresolved");
  return {
    ok: true,
    draft: {
      manifest: result.data,
      state: "candidate",
      canPublish: false,
      canCharge: false,
      blockers,
    },
  };
}

/** Identity rules for the future durable registry. A repeated repo/product pair is not a new product. */
export function classifyIntake(
  manifest: ProductManifest,
  existing: readonly ProductManifest[],
): "new" | "duplicate" | "conflict" | "revision" {
  const repoKey = (m: ProductManifest) => m.repository.toLowerCase();
  const sameId = existing.find((m) => m.productId === manifest.productId);
  const sameRepo = existing.find((m) => repoKey(m) === repoKey(manifest));
  if (
    (sameId && repoKey(sameId) !== repoKey(manifest)) ||
    (sameRepo && sameRepo.productId !== manifest.productId)
  )
    return "conflict";
  if (!sameId) return "new";
  const canonical = (m: ProductManifest) =>
    JSON.stringify({
      ...m,
      repository: repoKey(m),
      locales: [...m.locales].sort(),
      editions: [...m.editions].sort((a, b) => a.id.localeCompare(b.id)),
    });
  if (canonical(sameId) === canonical(manifest)) return "duplicate";
  const offers = (m: ProductManifest) =>
    JSON.stringify([...m.editions].sort((a, b) => a.id.localeCompare(b.id)));
  if (sameId.offerVersion === manifest.offerVersion && offers(sameId) !== offers(manifest))
    return "conflict";
  if (sameId.commit === manifest.commit && sameId.offerVersion === manifest.offerVersion)
    return "conflict";
  return "revision";
}
