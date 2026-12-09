## December 9, 2026: a flag-only PR takes the short CI path (branch `ci-flag-only`)

Owner, 12/9 4:31 AM, approving "4 where useful": a PR that changes only the `?neu=1` CSS skips the heavy jobs on its PR run.
- **What counts as flag-only:** `hostv2/src/neu*.css`, plus optionally their `hostv2/test/*.test.mjs` and HANDOFF.md.
- **What it skips:** jest, the 16 e2e shards, the e2e verdict, the backend, the CRA build and WebKit.
- **What still runs:** the fast gate (vitest including the scope test, parity, the token gate, the rest) and the hostv2 build.
- **What decides it:** `scripts/ci-flag-only.mjs`. It looks at the whole PR (base...head). Any other file, any push to main, or any doubt means "no".
- **Main always runs everything** before a deploy.
- **Test:** `src/lib/__tests__/aFlagOnlyPrTakesTheShortPath.test.js` pins the wiring. The decision was checked by hand with node on five cases.
