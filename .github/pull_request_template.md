## Summary

<!-- What changed and why. Link the issue if there is one. -->

## Changes

-

## Test plan

<!-- Check what you ran; say explicitly if a check does not apply. -->

- [ ] `npm test` / `npm run test:cov`
- [ ] `npm run test:e2e` (needs MongoDB)
- [ ] `npm run build`
- [ ] Check-only ESLint: `npx eslint "{src,apps,libs,test}/**/*.ts"`

## Risk classification

<!-- Auto-merge only when every box in the first group holds.
     Anything in the second group needs human review before merging. -->

Auto-merge eligible (all must hold):
- [ ] CI green and relevant tests run locally
- [ ] Small diff, low-risk/non-critical change (docs, tests, typo, small non-breaking fix)

Ask-before-merge if any apply:
- [ ] Auth/security, DB schema/migrations, payments, secrets/env
- [ ] CI/deploy configuration
- [ ] Breaking API change
- [ ] Large or uncertain diff, red/flaky CI, or needs manual checking
- [ ] Changes `AGENTS.md` or other agent/instruction files
