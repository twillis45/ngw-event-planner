# c7cf752f vs c23cde97 (#335 kit Guests > Updates), live 03:18 EST 2026-11-29

## Regressions
None. 33/33 steps exit 0; run.cjs 0 FAIL. All logs identical to c23cde97 except below.

## Expected change — #335 (signed-out side)
- Updates, signed out, both apps, all sizes/themes: still "Updates and guests' questions need this plan saved to your
  account. Sign in", now followed by "Everything that went out — Nothing has gone to guests yet. The invite, nudges and
  updates show here: to whom, how and when." (signedout-kit, hostv4-batch).
- Compose box (written from the plan, blank disables Post/Copy/Text it, Copy/Text it send nothing) is signed-in only:
  batched into the signed-in session with the #347 real send (no Post). Not yet verified.
