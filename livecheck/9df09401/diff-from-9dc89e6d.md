# 9df09401 vs 9dc89e6d (#346 kit fields follow the plan + singular guest, invite-gate name, Create by-name), live 01:19 EST 2026-11-29

Note: #344 (c23cde97) deployed at 02:08 mid-pass; steps after ~lock-hostv4 (sc-hostv4, pane, wf, e2e) ran on c23cde97.

## Regressions
None. 31/31 steps exit 0; run.cjs 0 FAIL. All other logs identical to 9dc89e6d (ignoring order and aborted-write counts).

## Expected changes
- #346 pane: Ada's Email field shows the imported address after import, both apps, 1194 + 1440; one Ada stored.
  Matches pre-merge 6219e54c exactly (live baseline was blank field).
- #346 singular: guests-e2e "How many of your 1 are kids?" → "Is your one guest a kid?" (390 + 1194). Fixes the
  workflow finding.
- #344 (on c23cde97, picked up by e2e): the "About how many are coming?" question has 5 controls (was 4) — the typed
  count. Verified properly in the c23cde97 pass.
- section-check: "Your invite Sent" press now also fires a second Sentry beacon (analytics only; no app write).

## Not covered by this pass
Invite-gate event name and Create's "by name?" are not on the e2e path (it starts from a seeded plan). Parent reports
both pass at 390 + 1194. workflow-check without &guests=kit measured the old sheet (default not flipped until #338).
