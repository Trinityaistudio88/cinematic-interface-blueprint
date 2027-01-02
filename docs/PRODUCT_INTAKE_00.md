# Portfolio intake 00 — local candidate contract

The existing Developer / Commercial readiness screen validates an explicit v1 JSON manifest in memory. It cannot read GitHub, persist a product, approve a release, create a GHL offer or execute an action. Trusted server-side evidence, authentication, storage and approvals are required for those next gates. The example is synthetic and has no price.

Fields: schemaVersion (1), productId (stable slug), displayName, repository (owner/name), commit (40-character lowercase SHA), offerVersion (slug), locales (en/es, unique), editions (unique id, positive integer USD minor units or null, currency USD, billing one-time/monthly/annual). Strict schema rejects unknown keys. Never add secrets, credentials or customer data. Null price blocks launch. A SHA is syntactic only, not proof of an actual release.

The pure classifyIntake helper distinguishes new, duplicate, revision and identity conflicts; a durable server must implement transaction-safe uniqueness and authorization, not rely on client-side classification. Candidate always has canCharge/canPublish false. Neither approval nor evidence is accepted from imported content. Future versions must be explicit and tested.

Next: owner G1 live verification; verified gateway G2; authoritative versioned product registry (through managed database workflow), receipt verification, exact-approval policy, durable missions and adapters. No production operation is commissioned by this prompt. Rollback via ordinary revert of the PR, never history rewriting.
