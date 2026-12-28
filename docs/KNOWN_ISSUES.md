# Known Issues

## Critical

None currently.

## High

### Remote environments.ts may differ from local
The `src/lib/registry/environments.ts` file was pushed with manually reconstructed content. The local file is 35,055 bytes but the pushed version may have import mismatches or missing sections. **Action needed:** Verify remote file compiles correctly.

### developer-extended.tsx abbreviated variant
The pushed `src/features/screens/developer-extended.tsx` uses different props (`{ section }: Props` where `Props = { id, name, description }`) than the local file. The pushed version imports types like `ArchComponent`, `TerminalSession`, `TestResult`, `ReviewFinding` from contracts — these may not exist in the pushed contracts file. **Action needed:** Verify imports match.

### package-lock.json not pushed
The `package-lock.json` (384,783 bytes) was too large for a single push call and was not pushed. The remote repo may have an outdated lockfile. **Action needed:** Push in chunks or skip if not critical.

## Medium

### Junk commits on main
Several test commits pollute main: `3287b7d`, `db7f58c`, `4b18252`, `17d6978`, `d86cda0`, `13dc199`, `c9d418a`, `0a81c0b`, `6488c3e`, `e174a1c`, `bc47ad0`, `8c1f374`, `33720ab`, `87d74f6`, `0b5b309`, `35764fc`, `9cbb0cd`, `75490de`, `0e7a7ca`, `3cc283a`. These were connectivity tests. **Action needed:** Consider history cleanup or leave as-is.

### .gitignore was polluted
`.gitignore` contained literal text "dummy" and "x" from test pushes. **Fixed:** Restored proper .gitignore in commit `87d74f6`.

## Low

### Missing test coverage
`src/test/prompt05.test.ts` was pushed but may not match the actual test file structure. **Action needed:** Verify test file imports and assertions.

### Documentation may be outdated
`docs/FEATURE_REGISTRY.md` was regenerated but may not reflect actual remote state if environments.ts differs.
