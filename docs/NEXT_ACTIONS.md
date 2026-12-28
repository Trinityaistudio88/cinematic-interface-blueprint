# Next Actions

## Immediate (Before Merge)

1. **Verify remote compiles** — Clone repo, run `npm install && npm run build` to check for import errors in `developer-extended.tsx` and `environments.ts`
2. **Fix package-lock.json** — Push updated lockfile or regenerate on remote
3. **Verify test suite** — Run `npm test` to ensure `prompt05.test.ts` passes
4. **Check CUSTOM_SCREENS keys** — Verify all custom() view keys in environments.ts have matching entries in `src/features/screens/index.tsx`

## Short Term

5. **Implement backend services** — Replace `pending()` calls in `src/lib/api/client.ts` with real service implementations
6. **Add Supabase migrations** — Create database schema for developer domain (repositories, missions, workspaces, etc.)
7. **Integrate GitHub API** — Implement repository, file, branch, PR, and issue operations
8. **Set up execution workers** — Container orchestration for builds, tests, and deployments

## Medium Term

9. **Implement agent runtime** — Execute AI employees with capability enforcement
10. **Add model gateway** — Route requests to AI providers with credential management
11. **Build package inspector** — Sandbox for ZIP/GitHub package analysis
12. **Create marketplace** — Skill/plugin discovery and installation
13. **Implement preview hosting** — Deploy previews for branches/PRs
14. **Add deployment providers** — Vercel, Netlify, Railway integrations

## Long Term

15. **Browser automation** — Cloud browser sessions with safety controls
16. **Desktop companion** — Local execution environment for computer control
17. **Mobile companion** — Phone control with platform-specific limits
18. **MUSE integration** — External AI employee protocol
19. **n8n automation** — Workflow library and triggers
20. **Observability** — Metrics, tracing, and alerting for all services

## Cleanup

21. **History cleanup** — Consider squashing test commits or force-pushing clean history
22. **Documentation** — Update README with setup instructions
23. **CI/CD** — Add GitHub Actions for build, test, and deploy
