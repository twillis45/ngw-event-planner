# Claimed-built re-verification (2026-12-13)

Independent re-check of 48 canvas boards (artifact `Xs2NMYKQ9LpKQv4iwF2nUv`) against `origin/neu-preview` at `ebc5640e1`, from the code, with the builders' own specs run in a real browser. Method follows `2026-12-12_CANVAS_CODE_PARITY.md`. No app code was changed (three faults were put in for red-proofing and restored; see "Red-proofing").

**Rule used.** BUILT = code I opened renders the board's distinctive copy and structure, AND a spec I ran (or my own probe) opens that screen and asserts the copy. NOT REACHED = the code renders the copy but nothing I ran opened the screen. PARTLY = something the board draws is missing or differs. Everything here is behind `?neu=1`.

**Board text.** Read from a cached download of the artifact's `project/<ID>.dc.html` files (the same files `read_file` serves; I re-read TD1 live and its size matches, 10,353 bytes, version `1797150970-f5c5`). I did not re-read every other board live.

## Counts

| Status | Boards |
|---|---|
| BUILT | 28 |
| PARTLY | 18 |
| NOT BUILT | 0 |
| NOT REACHED (code present, screen never opened) | 2 (HR4, CL3) |
| **Total** | **48** |

Of the 28 BUILT, RK4 and MN8 are proven at phone width only; desktop is NOT REACHED for both. Of the 18 PARTLY, five (SE2, SE3, SE4, HR7, HR8) have no spec that opens them, and HR5's tabs are not opened by anything I ran; the rest are PARTLY because a spec that passes shows copy the board draws is missing.

## Specs run (built with `AUTH_BYPASS=false npm run e2e:build`, ports moved to 76xx locally, `--workers=2 --retries=0`, under `pwlock.sh`)

Projects: `desktop` (1440) and `mobile` (430), because RK4/MN8 and several others skip at desktop and only prove at the phone.

| Spec | Result |
|---|---|
| groupMoneyA | 17 passed, 3 skipped (RK4 x2 and MN8 skip at desktop by design) |
| venueAddressSpaceSet | 6 passed |
| seatsMoreSheet | 1 passed, 1 skipped (desktop skip) |
| spaceWhatToBring | 1 passed, 1 skipped (desktop skip) |
| hiringDepositConfirmedPaste | 2 passed, 2 skipped (desktop skip) |
| flightsStages | 32 passed |
| readThisLink | 14 passed |
| dayBoards | 6 passed |
| riskBoards | 1 passed, 1 skipped (desktop skip) |
| moneyBoards | 6 passed |
| callsBoards | 4 passed |
| hireBoards | 1 passed, 1 skipped (desktop skip) |
| moneyMoreSheet | 6 passed |
| moneyOverTheWayBack | 4 passed |
| seatSpaceBoards | 2 passed, 2 skipped (desktop skip) |
| venueBoards | 6 passed |
| My probes (temporary, not committed; kept outside the repo) | TD8, HR4, CL3 at mobile; MN8, RK4 at desktop (see findings) |

Every spec passed; none failed. A passing spec proves what it asserts and no more: the desktop skips mean those boards are proven on the phone only.

## Board table

Spec column: the spec that opened the screen and asserted its copy, or NOT REACHED. Evidence is the rendering code.

### Money A

| Board | Claimed | Mine | Evidence | Spec | Gap |
|---|---|---|---|---|---|
| TD1 | built | BUILT | `DayPage.jsx:472-482` | dayBoards TD1; groupMoneyA TD1 (x2) | The dial inlay "Doors · penciled 3 PM" not found (hollow penciled dots exist, `neu-dial.css:53`) |
| TD10 | built | BUILT | `NeuDayDrafts.jsx:20-30`; `HostShellV2.jsx:24718` | groupMoneyA TD10 | Entry button appears only when the venue has a name or city |
| TD8 | built | BUILT, live day only | `NeuDayDrafts.jsx:40-43`; `DayPage.jsx:953-954` | groupMoneyA TD8 (today pinned to the event day) | My probe 20 days out: no "Draft everyone's part today", no More key |
| TD11 | built | PARTLY | `DayPage.jsx:615-652` | groupMoneyA TD11 | Board's "Walk it again · From the top, as it ran" row and "The dial is closed." line are absent from the as-it-ran screen ("Walk it again" exists only on the all-clear screen, `DayPage.jsx:665`) |
| TA3 | built | BUILT | `HostShellV2.jsx:24654-24668` | groupMoneyA TA3 | Entry "If it rains ›" only for outdoor events (`HostShellV2.jsx:13457`) |
| RK4 | built | BUILT (phone) | `HostShellV2.jsx:4269-4278`; `NeuBxB.jsx:328` | groupMoneyA RK4 x2, mobile only; desktop NOT REACHED | Code also renders at desktop but nothing proves it there |
| MN8 | built | BUILT (phone) | `NeuBudgetDial.jsx:93-151` | groupMoneyA MN8, mobile only; desktop NOT REACHED | Desktop path to the editor not found by my probe |
| RK1 | not built | PARTLY | `RisksPartPage.jsx:62-80`; `src/lib/riskSeverity.js:73` | riskBoards RK1/RK2 (mobile) | "If it happens ›" link absent; the "Safety — plan this first" head is in the desktop board only (`NeuBxB.jsx:70`) |
| RK2 | not built | PARTLY | `RisksPartPage.jsx:72-73` | riskBoards RK1/RK2 (mobile: cover moves the count and brings the next up) | Same as RK1; the "covered" row state is not drawn as the board shows |

### Money B

| Board | Claimed | Mine | Evidence | Spec | Gap |
|---|---|---|---|---|---|
| VN2 | built | BUILT | `NeuVenuePage.jsx:135`; `HostShellV2.jsx:2161,18093` | venueAddressSpaceSet | none found |
| VN3 | built | BUILT | `NeuVenuePage.jsx:140` | venueAddressSpaceSet | none found |
| VN4 | built | BUILT | `NeuVenuePage.jsx:77-81,145-158` | venueAddressSpaceSet | The "Notes are samples" line is a board annotation, not drawn |
| SE5 | built | BUILT (phone) | `SeatingPartPage.jsx:95-106` | seatsMoreSheet (mobile) | "Spread everyone..." row is shown only while someone still needs a seat (`:98`); the board shows it with 12 of 12 seated |
| SS2 | built | BUILT (phone) | `NeuSpaceBring.jsx:23-43` | spaceWhatToBring (mobile) | none found |
| SS4 | built | BUILT (phone) | `NeuSpaceBring.jsx:45-60` | spaceWhatToBring (mobile) | Three of the four keys open places that already existed, not this board's screens (the spec says so) |
| HR10 | built | BUILT (phone) | `NeuHiring.jsx:250-302` | hiringDepositConfirmedPaste (mobile) | The server read is mocked at the network; the spec does not prove the read is good |
| HR2 | built | BUILT (phone) | `NeuHiring.jsx:145-156` | hiringDepositConfirmedPaste (mobile) | none found |
| HR4 | not reached | NOT REACHED | `NeuHiring.jsx:193-203` | none; my probe tried two fixtures (one confirmed + one open vendor: only a "booked" card shows; one confirmed vendor alone: hands over to the done card, no "Confirmed for the day") | Code is there; no screen I opened shows it |
| CL3 | not reached | NOT REACHED | `NeuCalls.jsx:134-139` | none (callsBoards says CL3 is not covered); my probe tapped answers 5 times, then no answer key and no done card | Code is there; not opened |
| SE2 | not built | PARTLY | `NeuSeats.jsx:86-130`; `HostShellV2.jsx:8091` | NOT REACHED | Tokens, tray, households switch exist; board's "Spread evenly — 6 and 6 ... Undo" and "landed at different tables" lines are not on this page |
| SE3 | not built | PARTLY | `NeuSeats.jsx:100-130`; `HostShellV2.jsx:22081` | NOT REACHED | "Seats per table − 8 +", diet counts, "Seat with easy access", "Never mind" are in the old sheet or absent here |
| SE4 | not built | PARTLY | `NeuBxB.jsx:226-244` (desktop two-pane only) | NOT REACHED | Phone's "The floor plan" row opens the old floor-plan sheet, not this board |
| HR7 | not built | PARTLY | `HostShellV2.jsx:1463,28815,29263,29313` | NOT REACHED | Tabs, balance, "Payment reminder · the app's own draft", a hold to mark paid exist; copy differs ("Agreed to pay ($)" is an input, no "playbook's range" line seen) |
| HR8 | not built | PARTLY | `HostShellV2.jsx:29472,29520` | NOT REACHED | "Analyze with AI" and "AI-extracted — verify against the original" exist; "Their certificate of insurance" row copy and "Mark asked / Not needed" keys not matched |

### Flights (spec: flightsStages 32 passed, readThisLink 14 passed)

| Board | Claimed | Mine | Evidence | Gap |
|---|---|---|---|---|
| FLC1 | built | BUILT | `FlightsCockpit.jsx:227-245` | Find fares key only when a fare service is configured (said on screen) |
| FLC2 | built | PARTLY | `FlightsCockpit.jsx:177-182,252-265` | Board draws editable From, To, Leave, Return after a link is read; code has Flying from only |
| FLC3 | built | PARTLY | `FlightsCockpit.jsx:328-374` | Typed fare has no Total field and no "Type stops and time too if you like"; a looked-up fare's total has no editor |
| FLC3-D | built | PARTLY | `FlightsCockpit.jsx:365-372` | Same as FLC3 |
| FLC3-IP | built | PARTLY | `FlightsCockpit.jsx:365-372` | Same as FLC3 |
| FLC4 | built | BUILT | `FlightsCockpit.jsx:394-402` | none found |
| FLC4-D | built | BUILT | `FlightsCockpit.jsx:394-402` | none found |
| FLC5 | built | PARTLY | `FlightsCockpit.jsx:405-428` | No "Paid · marked by you" row (the code says "we didn't take payment") |
| FLC6 | built | BUILT | `FlightsCockpit.jsx:212-224` | none found |
| FLC7 | built | BUILT | `FlightsCockpit.jsx:270-281` | none found |
| FLC8 | built | BUILT | `FlightsCockpit.jsx:282-298` | none found |
| FLC9 | built | PARTLY | `FlightsCockpit.jsx:300-308` | No "Change dates" key or date editor |
| FLC10 | built | BUILT | `FlightsCockpit.jsx:309-320` | none found |
| FLC11 | built | PARTLY | `FlightsCockpit.jsx:333-343` | Price is in a sentence, not struck through (no `line-through` in `neu-flights.css`) |

### Earlier merged batches (the 10 I judged most load-bearing)

| Board | Mine | Evidence | Spec | Gap |
|---|---|---|---|---|
| MN3 Log a payment | BUILT | `HostShellV2.jsx:29892-29911` | moneyBoards MN3 | none found |
| MN6 Expected costs | BUILT | `PartsKitV2.jsx:473-485` | moneyBoards MN6 | none found |
| MN9 Not in this total | BUILT | `NeuNotInTotal.jsx:11-20` | moneyBoards MN9 | none found |
| MN10 Money ⋯ | BUILT | `PartsKitV2.jsx:526-532` | moneyMoreSheet (6 passed) | none found |
| MN11 Over the way back | PARTLY | `PartsKitV2.jsx:379-397` | moneyOverTheWayBack | Hatch, picked keys, tally, Open the list built and measured; the board's headline "Over your $400 budget by $327" and "Start with what's still flexible" lines are not in the code verbatim |
| TD5 Live | PARTLY | `DayPage.jsx:544-597`; `NeuVpDay.jsx:199` | dayBoards TD5 | "Everyone's dial moves (C13)" and "Taps wait on this phone (C17)" lines and the helper chips are not found (multi-device sync is not live) |
| TD9 If something goes wrong | BUILT | `NeuIncidentPlan.jsx:19` | dayBoards TD9 | none found |
| CL2 An open call | BUILT | `NeuCalls.jsx:12-20,100-140` | callsBoards CL2 | none found |
| CL5 Calls ⋯ | BUILT | `CallsPartPage.jsx:108-110` | callsBoards CL5 | none found |
| HR5 The vendor card | PARTLY | `HostShellV2.jsx:5470,28815,28989,29598` | hireBoards (covers HR3's card, not the tabs or the ladder strip) | "The ladder climbs left to right" strip and its copy not matched; the tabs exist but nothing I ran opens them |

## Red-proofing

Three faults put in once each, the named spec watched failing, then restored (`git checkout` of the three files; rebuilt; the three specs pass again).

| Board | Fault | Result |
|---|---|---|
| HR2 | `NeuHiring.jsx:148` "due on the day" changed to "due soon" | hiringDepositConfirmedPaste HR2 failed (text not found) |
| MN8 | `NeuBudgetDial.jsx:140` "Sized for N guests." line removed | groupMoneyA MN8 failed (expected "Sized for 12 guests.") |
| SE5 | `SeatingPartPage.jsx:105` "A buffet?" changed to "Buffet" | seatsMoreSheet SE5 failed (expected "A buffet? a seat for each guest...") |

The other BUILT boards are not red-proofed by me; their specs say "NOT red-proofed" in their headers.

## Corrections (every claim I narrowed or rejected)

| # | Claim | My finding |
|---|---|---|
| 1 | RK1, RK2 "not built" | Rejected. Both are built in part (`RisksPartPage.jsx:62-80`, commit `cca8eef64`) with a passing spec on the phone. PARTLY. The claim is stale. |
| 2 | SE2, SE3, SE4, HR7, HR8 "not built" | Rejected. Each has code that draws part of the board. PARTLY, not reached by any spec. |
| 3 | TD11 "built" | Narrowed to PARTLY: no "Walk it again" row or "The dial is closed." line on the as-it-ran screen. |
| 4 | FLC3, FLC3-D, FLC3-IP "built" | Narrowed to PARTLY: typed-fare Total field and its note are absent, matching the builder's own "no editor" gap. |
| 5 | FLC2 "built" | Narrowed to PARTLY: To, Leave and Return are not editable after a read (a gap the builder did not list). |
| 6 | FLC5, FLC9, FLC11 "built with known gaps" | Confirmed, and narrowed to PARTLY: no Paid row, no date editor, expired price not struck. |
| 7 | "RK4 phone only" | Half right. The spec proves phone only. The code also renders at desktop (`NeuBxB.jsx:328`), but my desktop probe could not open the Risks section by name (8 second timeout), so desktop is unproven, not unbuilt. |
| 8 | MN8 built | Proven at phone only. The spec's skip text for MN8 talks about "the risks page", a copy-paste from RK4; no desktop route to the editor was shown. |
| 9 | "TD8 reachable only on the live day" | Confirmed by my probe: 20 days out the entry button and the More key do not exist. The spec passes only with today pinned to the event day. |
| 10 | "HR4 unreachable" | Confirmed for two fixtures. The code is at `NeuHiring.jsx:193-203`. A plan with every step done hands over to the done card; a plan with one done and one open vendor focuses the open one. |
| 11 | "CL3 not reached" | Confirmed. After five answer taps my probe found no answer key and no done card. |
| 12 | TD5, MN11, HR5 (earlier batches, treated as built) | Narrowed to PARTLY, see table. |
| 13 | SE5 "built" | Built, but the Spread row is hidden once everyone is seated; the board draws it with 12 of 12 seated. |
| 14 | Specs run on "desktop" | Six specs skip at 1440 (seatsMoreSheet, spaceWhatToBring, hiringDepositConfirmedPaste, riskBoards, hireBoards, seatSpaceBoards). Their boards are phone-proven only. A "passed" count on desktop includes those skips. |

## Recommended next build order

**(a) Code, each with its machine check**

1. FLC5 Paid row. Check: flightsStages books a fare, marks it paid, asserts "Paid" and "marked by you", and the Your money Flights line; red-proof by removing the row.
2. FLC9 Change dates. Check: flightsStages none-stage clicks "Change dates", edits both dates, asserts the saved trip dates and a new search uses them.
3. FLC11 expired price struck. Check: computed `text-decoration-line` is `line-through` on the expired price node.
4. FLC3 typed-fare Total field and looked-up fare total editor. Check: edit a total, assert the card, the "What choosing changes" aside, and Your money all show the new figure (the "edited by you" badge already exists).
5. FLC2 editable To, Leave, Return after a read. Check: change a date, save, assert the stored trip.
6. TD11 "Walk it again" row and "The dial is closed." line. Check: groupMoneyA TD11 asserts both; red-proof.
7. RK1 "If it happens ›" link. Check: riskBoards asserts the link and its target.
8. Desktop proof for RK4 and MN8: either un-skip with a desktop route or add a two-pane spec. Check: the spec runs (not skips) on `--project=desktop`.
9. HR4 and CL3: write a fixture that reaches them (a vendor tap that shows the confirmed card; a calls plan where every call settles). Check: a spec asserts "Confirmed for the day" with "They replied: ..." and "Every call is made."
10. Specs for SE2, SE3, SE4, HR5 tabs, HR7, HR8 so their PARTLY becomes measurable. Check: each opens the screen and asserts its board's copy; then close the copy gaps in the table.
11. MN11 headline and lead line; TD5 helper chips. Check: moneyOverTheWayBack and dayBoards assert the board's lines.

**(b) Owner**

- Whether a booked flight carries "Paid · marked by you" (FLC5 says so; the code says "we didn't take payment").
- How much multi-device sync TD5 should promise (C13/C17 lines) before it is live.
- The Duffel account and token for real fare lookups (FLC7-FLC11 run on a fake service in the e2e build).

**(c) Real players**

- A real helper on a live day for TD8 (the only day it appears) and TD11.
- A real vendor reply pasted into HR10 (the read is mocked in the spec).
- An iPad and a phone pass of the Flights stages with a real fare service.
- Someone other than the builder opening each PARTLY screen on a device.

## Uncertainty

- Board text is from the cached artifact download; only TD1 was re-read live.
- PARTLY calls rest on copy not found by search. A phrase built from pieces (like "Two found, one typed") will not match a plain grep; I confirmed FLC3's against the spec's assertion, but a missed dynamic string elsewhere is possible.
- The probes were single runs at the phone (and two at desktop). A negative probe (TD8 far day, HR4, CL3, desktop RK4 and MN8) shows "I did not reach it", not "it cannot be reached".
- Specs read the preview build from this worktree, not the deployed preview URL.
