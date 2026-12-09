## December 9, 2026: the neu preview lane, and main's short path (branch `ci-preview-lane`)

Owner, 8:38 AM: "For the neu build out can we forget all the testing at the beginning and push changes to show up right away." Then "Yes both" to: (1) a preview site with no tests, (2) the short path on main for flag-only CSS.
- **`/hostv2-next/`:** a push to branch `neu-preview` publishes that branch's hostv2 there in minutes. It runs no tests, no unit suite, no pytest and no tag.
  - The site everyone uses (`/`, `/hostv2/`) is rebuilt from the newest main whose Checks passed, never from the preview.
  - Every main deploy rebuilds `/hostv2-next/` from the branch, so the preview is never dropped.
  - Same origin, same sign-in and data. Try things that save on a test plan.
- **Main's short path:** `scripts/ci-flag-only.mjs` also decides on a push to main, from the push's own range (`before..sha`). A flag-only squash merge skips the heavy jobs, and its deploy starts in minutes. Any other file runs everything.
- **Test:** `aFlagOnlyPrTakesTheShortPath` updated. The workflow files parse as YAML. Not yet run end to end; the first push to `neu-preview` is the check.
- **To use:** `git push origin <work>:neu-preview`, then open `events.noguessworksystems.com/hostv2-next/?neu=1` (use `--force` to replace what's there).
