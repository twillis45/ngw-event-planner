# Merge fixes after neu-dead-controls-r2 and neu-space-rebuild (12/15/2026)

Branch `neu-merge-fixes`, from `origin/neu-preview` 92a16f5e5 (merge b542d4c93). Two specs went red on the merged build that were green on
the branches' own builds. Neither was a flaw in either branch alone; each was an interaction.

## 1. heroTellsTheTruth "R3b ask location" at 740x360 and 667x375

**Cause.** Dead-ends F5 (`whyOff.jsx`, dead-controls r2) draws "Type the place first." beside the address Save key. In `renderVenueCapture` the
reason was a flex sibling of the field, so it took the field's width: the label wrapped to two lines and the row grew from 72 to 90px. The
sideways phone recipe (`neu-vp-shell.css`, hero-truth R3) keeps an ask's key inside a 118px answer slot that scrolls; "I'll sort this" sits
under the row and its centre fell past the slot's bottom (336 against 302), so the slot clipped it and `elementFromPoint` returned `.escreen`.
Measured with a chain dump of overflow and rects, not guessed.

**Fix.** The reason is drawn under the row, not in it (HostShellV2 `renderVenueCapture`), and in the sideways recipe the line is kept for assistive
tech and the button's title but not drawn (`.why-off` visually hidden under that recipe's selector only). Portrait, 1440 and every other size still draw it.

## 2. aHandOpenedCardClosesOnTheFirstDone ("a card opened by hand: one Done leaves no layer", Checklist, default look)

**Cause: neither the merge nor the real clock.** The spec passes on a build of `origin/neu-dead-controls-r2` alone and fails on preview, but the
clock is fixed (`page.clock.setFixedTime`, 4/20/2027) so the real date is not the input. The input is the seed's `createdAt`
(2027-04-20, 51 days before the 6/10/2027 trip). Preview carries e6d760f34 (lodging audit C3/G7, in `playbookChecklist`): a trip step is never
dated before the day its plan was made. The seed's early steps now pile into April ("April, Through Apr 30, 21 left; May; Early June"), so
the "February" row the spec opens does not exist. Proof: probe on the merged build printed exactly those phases; the same spec on r2 alone passed.

**Fix.** The spec makes the plan in October 2026 (`createdAt` override, spec-local; the shared `deadControlsCouples.json` is untouched). The
spec's assertions are unchanged.
