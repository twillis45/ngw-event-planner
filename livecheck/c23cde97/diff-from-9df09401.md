# c23cde97 vs 9df09401 (#344 owner rulings: typed count, headcount host not chased, selected Reply look), live 02:08 EST 2026-11-29

## Regressions
None. 33/33 steps exit 0; run.cjs 0 FAIL.

## Expected changes — #344 verified live, matches pre-merge (premerge/pull_344_merge-2fee28b4)
- rulings-344 both apps, 390 + 1194: count is a typed field (+ → 151, blank held, 151 after blur); headcount host with
  5 names sees "Planning around 40 · 5 on the list", no reply bar, no reply text on rows; after invites go out the reply
  bar returns; chosen Reply segment background = --sel (hostv2).
- guests-kit "pathSteps" 1 → 0 at all 5 sizes: probe artifact. It counts lines that are a bare 1–4; the stepper's
  number was a <span> ("1"), now an <input> whose value innerText doesn't read. Path itself unchanged (e2e steps same).

## Unchanged
Every other log identical to 9df09401 (ignoring order, aborted-write and Sentry beacon counts).
