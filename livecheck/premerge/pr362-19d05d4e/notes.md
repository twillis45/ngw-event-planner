# #362 pre-merge (19d05d4e): Shell S1 behind ?shell=new — PASS, but it needs main merged in again

## Without the flag (the default must be unchanged)
- **Set:** full, with run.cjs using `EXTRA_QS='&guests=old'`.
- **run.cjs:** 0 failing steps.
- **Every probe matches pr362-913e1cc8,** the earlier #362 run that passed. The only differences:
  - **signedout-kit:** the Send sheet now also offers "I already sent it another way". That came in with main and is expected.
  - **header at 390-touch-dark:** one run showed the sample plan ("Sample Saturday, January 9"). Two re-runs on the same build showed the seeded plan, so this is flaky, not a change.
  - sheets-esc is still at its 13-BAD baseline; kit-keys still has the known Nudge focus timeout.

## With ?shell=new (shell-362)
- **390:** the bar reads Next step · Your plan · The Day · After, and each tab gets aria-current="page".
  - All 19 Your plan rows open.
  - No sideways scroll, unnamed controls or small targets on any tab, and 0 page errors.
- **834 and 1194:** unchanged by the flag (old bar at 834, rail at 1194), the same as before.

## The head is behind main
- 19d05d4e doesn't contain 1d04af5b (#361, #353, #368). So in this build:
  - calics shows no step alerts;
  - palette-361 shows "The spread & shopping".
- That's staleness, not a regression from #362.
- `git merge-tree origin/main` shows a **CONFLICT in hostv2/playwright.config.mjs**. #363 (32c19e11) has the same conflict. HostShellV2.jsx auto-merges.
- **Ask:** merge main into both again. I'll re-run calics, palette-361, e2e and shell-362 on the new head; that's a quick check.
