# #409 live on 95c7da3a (4:51 PM EST, Dec 1) — an open card holds until it is still

Read-only network (writes aborted), made-up E2E_TEST_ plan with three vendors, People you're hiring, open the catering
card. Card top measured before and after. Probe: livecheck/hold-409.cjs → hold409/.

| Case | 390 | 402 | 1194 |
|---|---|---|---|
| "Mark asked" (browser anchoring on) | 0px | 0px | 0px |
| "Mark asked", anchoring off, line above re-wraps at 600ms and 850ms | 0px | 0px | 0px |
| Typing 555 in the open card's Phone field | 0px | 0px | 0px |

9/9, no page errors, no non-GET requests. #401 (Wave 2 group D) is merged and deploys next; the full pass restarts then.

## Follow-up at 390, both shells, overflow-anchor:none injected (parent's ask)

| Case at 390 | default | ?shell=new |
|---|---|---|
| Mark asked, anchoring off | 0px | 0px |
| Mark asked, anchoring off, late re-wraps at 600/850ms | 0px | 0px |
| Mark asked, then a 300px wheel scroll 60ms later | card moved the full 300px, not pulled back | same |
| Mark asked, anchoring on | 0px | 0px |
| Typing 555 in Phone | 0px | 0px |

10/10 (hold409b, hold409c). With ?shell=new&parts=new the section opens as the part page, which has no .vcard; the
hold (scoped to `.sheet .vcard.open`) does not apply there, and the probe did not reach a vendor card from the part
page's rows (tap timed out). Not measured; not counted as a miss.

## Known defect on 95c7da3a: part-page vendor row opens the card off screen at 390

?shell=new&parts=new → People you're hiring (part page) → tap a vendor row → the People you're hiring sheet opens with
that card open (`.sheet[role="dialog"] .vcard.open`). Probe: livecheck/partcard-409.cjs → partcard/.

| Width | Example Rotisserie (catering) | Alder Rentals |
|---|---|---|
| 390 | name at −855px (card top −868, card 2723px tall) — off screen | name at −840px — off screen |
| 1194 | name at 268px — in view | name at 268px — in view |

Parent reports the fix is on branch v2-sheet-frame (PR coming). Recheck: name toBeInViewport at 390.
