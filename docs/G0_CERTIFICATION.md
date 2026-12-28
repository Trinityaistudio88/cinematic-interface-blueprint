# G0 — architecture recovery and certification
Date: 2026-12-27 (America/Bogota). Scope: private OMNI frontend recovery; not live backend certification.

## Recovery decision
The recovery branch parent is 936f1692715ab8bca646f7dda7f339bca2d60c95.
The concurrent main head 1ac1cbece0fb63ada3952b3451ffafed1070269c was compared against that parent. Only the environment registry changed. Both versions retain the same six environments and route set; the concurrent rewrite removed typed view metadata and shifted stable IDs. Preserve the typed registry with existing IDs and route parity, integrating main as a second commit parent (no rewritten history).

## Frozen install
Bun 1.3.5, fresh dependency directory, `bun install --frozen-lockfile`: 650 packages installed. Lock digest before and after: `71c613e3e74727822185d4a0e36dc2bcbba3e2aa655e5a852a3a10271a9e8af6`.

## Defects discovered and corrected
- Missing associated mission title and objective labels.
- Slider names on non-semantic root rather than accessible thumb.
- Invalid MCP definition-list structure.
- Keyboard-inaccessible horizontal scroll in remote data, model and device capability tables, and timeline.
- Mobile overflow on both memory routes from grid/flex intrinsic sizing.
- Main landmark explicitly focusable for the skip link.

## Repeatable evidence
`scripts/g0-browser-audit.mjs` checks every registered route at 1440×900 and 390×844. It fails on incorrect status, page exception, error boundary, horizontal overflow, or automated axe WCAG 2.0/2.1 A/AA violation. It also checks mobile navigation, skip-link focus, local memory create/search/edit/delete and invalid-route behavior. External network requests are denied by the harness. These are synthetic UI-only tests. The optional G0_SCREENSHOTS directory records route screenshots; CI uploads screenshots, JSON reports and server log. Browser QA tools are installed separately from the application dependency graph.
 
GitHub Actions must report success for the exact recovery commit before promotion. No bypass, no direct push to main, no production deployment. A zero-violation automated scan does not prove full WCAG compliance; physical devices, screen-reader review and full human visual acceptance remain independent checks.

## Local verification results
- Final frozen-tree typecheck, all 38 tests in six suites and production build: passed.
- 85 routes × two viewports: 170/170 HTTP, render and overflow checks passed; zero automated axe findings. 170 screenshots captured locally; representative desktop home and mobile memory screenshots visually inspected.
- First pass: two mobile overflow failures and 38 rule/route findings (five rule IDs); second pass: zero overflow, one remaining phone-table focus issue; final pass: zero.
- Hydration-aware final rerun: all 170 checks passed after React attached controls; 170 screenshots captured. All four interaction scenarios passed (navigation, keyboard skip, session memory CRUD/search and invalid route). Initial interaction failures were caused by clicking before hydration; the harness now waits for explicit client readiness.
- Machine-readable evidence: [route results](evidence/g0/route-results.json) and [interaction results](evidence/g0/interaction-results.json). Screenshots are generated locally and published as CI artifacts rather than committed as 170 binary files.
- Final remote GitHub Actions status must be checked after the branch ref is advanced; local evidence is not remote CI.
- First remote browser job failed at tool installation because `ubuntu-latest` resolved to Ubuntu 26.04, unsupported by pinned Playwright 1.57.0. Pin runner image to Ubuntu 24.04 and rerun. Do not relax browser validation.

## Final G0 promotion evidence
Recovery candidate CI runs 52206325396 and 52206330367 both passed, including verified browser artifacts. PR #1 merged as 5e3cfda7eb1534036394075ef7acaae4cacdc45b; merged source tree matches the tested tree. Post-merge main run 52206791197 completed successfully. G1 uses this baseline.
