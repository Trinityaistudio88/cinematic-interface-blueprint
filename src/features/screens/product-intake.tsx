import { useState } from "react";
import { Panel, Tag } from "@/components/omni/primitives";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { inspectProductManifest, type IntakeResult } from "@/lib/contracts/product-intake";

const EXAMPLE = JSON.stringify(
  {
    schemaVersion: 1,
    productId: "example-product",
    displayName: "Example product",
    repository: "example/product",
    commit: "0000000000000000000000000000000000000000",
    offerVersion: "offer-v1",
    locales: ["en", "es"],
    editions: [{ id: "starter", amountMinor: null, currency: "USD", billing: "one-time" }],
  },
  null,
  2,
);

export function ProductIntake() {
  const [raw, setRaw] = useState("");
  const [result, setResult] = useState<IntakeResult | null>(null);
  return (
    <Panel title="Product intake — local validation">
      <p className="text-sm text-muted-foreground">
        Validate a repository manifest before preparing a launch. This draft is local to this
        screen; no repository, GHL, payments, or publishing connection is made. Do not paste secrets
        or customer details.
      </p>
      <div className="mt-4 grid gap-3">
        <label htmlFor="product-manifest" className="text-sm font-medium">
          Product manifest (JSON)
        </label>
        <Textarea
          id="product-manifest"
          rows={12}
          value={raw}
          maxLength={16384}
          onChange={(e) => {
            setRaw(e.target.value);
            setResult(null);
          }}
          placeholder="Paste a version 1 manifest"
        />
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            onClick={() => {
              setRaw(EXAMPLE);
              setResult(null);
            }}
          >
            Load example
          </Button>
          <Button disabled={!raw.trim()} onClick={() => setResult(inspectProductManifest(raw))}>
            Validate draft
          </Button>
          <Button
            variant="ghost"
            onClick={() => {
              setRaw("");
              setResult(null);
            }}
          >
            Clear
          </Button>
        </div>
        {result && (
          <div role="status" className="rounded-md border border-line p-3 text-sm">
            {!result.ok ? (
              result.errors.map((e) => <p key={e}>{e}</p>)
            ) : (
              <>
                <div className="flex flex-wrap items-center gap-2">
                  <strong>{result.draft.manifest.displayName}</strong>
                  <Tag>Candidate only</Tag>
                </div>
                <p className="mt-2 break-all text-muted-foreground">
                  {result.draft.manifest.repository} · {result.draft.manifest.commit.slice(0, 12)}
                </p>
                <p className="mt-3 font-medium">Launch gates — all unverified</p>
                <ul className="mt-2 grid gap-1">
                  {result.draft.blockers.map((b) => (
                    <li key={b}>• {b}</li>
                  ))}
                </ul>
                <p className="mt-3 text-muted-foreground">
                  Cannot publish or charge. No record was saved.
                </p>
              </>
            )}
          </div>
        )}
      </div>
    </Panel>
  );
}
