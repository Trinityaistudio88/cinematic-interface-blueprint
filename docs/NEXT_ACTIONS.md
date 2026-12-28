# Next actions

How to continue without losing context.

1. Read `AGENTS.md`, this file, `IMPLEMENTATION_LEDGER.md`, `KNOWN_ISSUES.md`.
2. Prompts 01–05 are built as interface. The owner does not plan to send more prompt documents for the interface; ask before starting backend work.
3. Backend entry points already in place:
   - Replace implementations in `src/lib/api/client.ts` (keep the `ServiceResult` shape).
   - Developer services: `repositories`, `files`, `branches`, `commits`, `diffs`, `pullRequests`, `issues`, `devMissions`, `workspaces`, `terminals`, `tests`, `builds`, `previews`, `deployments`, `security`, `recovery`, `evidence`.
   - Set `Connection.verification` and `credentialRef` from real results; `connectionStatus()` then reports Verified live or Failed verification.
   - Return real `CheckResult`s from `runCheck`; fill `detectedCapabilities` and `testedCapabilities`.
   - Fill `models` from real discovery; `verified` capabilities only from real checks.
4. Before any real data: enable the backend, add owner sign-in, then move the session store collections to tables with per-owner access rules.
5. To add a screen: append to its environment in `src/lib/registry/environments.ts`; for a custom screen add the component under `src/features/screens` and register its key in `index.tsx`; run `bun scripts/generate-feature-registry.ts`.
6. After every prompt: update PROMPT_REGISTRY, IMPLEMENTATION_LEDGER, CHANGELOG, KNOWN_ISSUES, TEST_MATRIX and this file.
