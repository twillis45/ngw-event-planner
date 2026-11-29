# #362 pre-merge (913e1cc8): Shell S1 behind ?shell=new — PASS

## Without the flag (the default must be unchanged)
- **Set:** full, with run.cjs using `EXTRA_QS='&guests=old'`.
- **run.cjs:** 0 failing steps. It wrote its folder as `unknown-…`; it's moved into `run-out/`.
- **Compared with live 11ef7c2b, these are identical:** guest-sheet, header, replies, couples/lock/pane, kit probes, invite.
  - The only differences are environmental: the local server's read and network lists in signedout-kit, and Sentry or "blocked" lines in v2kit/invite.
  - sheets-esc has the same 13 known BAD lines.

## With ?shell=new (`livecheck/shell-362.cjs`, seeded made-up plan)
- **390x844:** the bar reads Next step · Your plan · The Day · After; the old bar and rail are gone.
  - Each tab gets `aria-current="page"` when pressed.
  - No sideways scroll, unnamed controls or controls under 44px on any tab, and 0 page errors.
- **Your plan:** all 19 section rows open, and the phone's Back returns to Your plan from every one.
- **834x1194 and 1194x834:** the flag doesn't change these layouts. The old bar shows at 834 and the rail at 1194, matching the PR's "on the phone".
- **Screenshots:** `shell/*-tab-*.jpg`.
