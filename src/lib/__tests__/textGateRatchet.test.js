// ─── THE RULE THE DISSENT SAID HAD NO INSTRUMENT ───────────────────────────
//
// Board ruling 2026-09-03, step 1: "a behavior claim needs an e2e; a
// source-text gate is a tripwire and is never cited as behavior coverage."
//
// The verification-honesty seat dissented that this is unenforced prose —
// nothing fails if someone reaches for a text gate tomorrow. It was right, and
// it was right FAST: the census published "35 hostv2 text gates", and within
// the same session the number was 36, because seamRunsInCi.test.js was added
// and nobody noticed the count move. A rule that cannot survive one session is
// a preference.
//
// So this is a RATCHET, not a ban. Adding a text gate is still allowed — it
// just cannot happen silently. Bump the number here, in the same commit, and
// say why the claim could not be an e2e. That is the whole enforcement: the
// choice becomes deliberate and reviewable.
//
// WHY A TEXT GATE IS THE RIGHT INSTRUMENT FOR THIS TEST, given what it polices:
// the claim here is about the CONTENTS OF THE REPO — how many files match a
// pattern. Reading files is direct evidence of that, not a proxy for it. The
// census's distinction is that text is wrong when it stands in for BEHAVIOR.
import fs from 'fs';
import path from 'path';

const ROOT = path.join(__dirname, '..', '..', '..');

// ── THE BASELINE ───────────────────────────────────────────────────────────
// Raise this ONLY with a line below saying what was added and why an e2e could
// not carry the claim. Lowering it needs no ceremony — that is the direction
// the ratchet wants to go.
//
//  36  2026-09-03  baseline at the ruling. 35 in the census + seamRunsInCi
//                  (which asserts checks.yml declares the vitest step — a
//                  claim about file content, so text IS the direct evidence).
// 36 -> 37 on 2026-09-18 for creationAddressCarries.test.js, with the reason
// this ratchet asks for: it asserts FILE CONTENT, not behavior. The claim is
// "no line in HostShellV2 re-derives 'is the venue set?' from `vf.name`" — a
// property of the source text, which is what a text gate can prove and a
// runtime test cannot. That distinction is not theoretical here: SIX copies of
// that rule existed, a behavior test only reaches the branches it renders, and
// the first fix reached exactly one of them.
//
// The BEHAVIOR half is not smuggled in. It lives in hostv2/e2e/ryanWay.spec.mjs,
// which drives creation and asserts no surface asks for a venue the plan
// already knows — with a negative control proving the ask still fires when
// there is genuinely no location.
// 37 -> 38 on 2026-09-18 for difmTruthfulness.test.js, with the reason this
// ratchet asks for: three of its four subjects are WRITES and CTA copy in a
// shell jest cannot execute (the reconfirm sweep's removed setTimeout staging,
// Skip writing thankYouSkipped rather than thankYouSent, and the draft sheet's
// unfilled-blank warning). Those are claims about the source, and a source
// assertion is the only thing that can hold them from here.
//
// The fourth subject — a drafted contact is never "silent" — is a real
// behavioural test against src/lib/vendorContact.js in the same file, and needs
// no shell text at all.
// 38 -> 39 on 2026-09-18 for choiceProvenance.test.js. THIRD bump in one day,
// which is worth naming rather than quietly adding: each was a shell WRITE or a
// shell LABEL, and jest cannot execute the shell. That is the ratchet working —
// it is making a real cost visible — not a loophole being leaned on.
//
// Of this file's 13 tests only 3 read shell text; the other 10 are genuine
// behaviour tests against src/lib/choiceProvenance.js, which is where the logic
// was deliberately put so it could be executed. The 3 assert the WIRING: that
// settleDecision builds its patch through the one write builder, that exactly
// one call site records an app pick, and that the settled card asks the
// accessor instead of asserting "Your call". Those are claims about the source,
// and no runtime test can make them — a behaviour test only reaches the
// branches it renders, which is exactly how six copies of the venue verdict
// survived a green suite earlier today.
// 39 -> 40 on 2026-09-18 for guestFacing.test.js. FOURTH bump in one day. The
// pattern is now the finding, not the exception: every one of the four was a
// claim about a hostv2 WRITE, LABEL or RENDER, and jest cannot execute hostv2.
// The ratchet is doing its job — making a real cost visible — but four in a day
// says the seam needs widening, not that the baseline should keep climbing.
// Logged in the tracker as its own item rather than absorbed silently again.
//
// This one guards the InviteV2 render that printed `event.parkingNotes`
// verbatim — the page GUESTS actually read, over a field that can hold the
// app's own bracketed template. The gate itself (guestFacing.js) is pure and
// fully behaviour-tested in the same file; only the "no surface reads it raw"
// sweep needs the shell's source.
// 40 -> 41 on 2026-09-18 for budgetIsSetOnce.test.js. FIFTH bump in one day, and
// the note above stands: the seam needs widening, logged as its own item. This
// one is not the shell-write case the other four were, though, and the
// distinction matters for whether the ratchet is being leaned on or used.
//
// 21 of its 22 tests are genuine behaviour against src/lib — the accessor itself,
// hostSpending, phaseProgress, taskEngine, budgetSwap, and the Reveal's rendered
// copy, all executed, with a negative control on each direction. Only the closing
// sweep reads source, and its claim is literally about source: "no engine keeps a
// private copy of the rule". Six did. Five of the six are library files a
// behaviour test could reach one branch of; the sixth is hostv2, and it is where
// the copy had drifted furthest — the fold and the editor it folds asked the same
// question two hundred lines apart, in different words. A behaviour test only
// reaches the branches it renders, which is exactly how six copies survived a
// green suite.
// 41 -> 42 on 2026-09-18 for calmNeverOverOverdue.test.js — a HOST-REPORTED
// defect ("Nothing needs you today. Not matching todos, have items overdue"),
// reproduced in jest against the real engine before a line was changed.
//
// 10 of its 14 tests are executed behaviour, including both premises and a
// negative control that ticks the rows off and proves the quiet comes back. The
// 4 source tests exist because the first fix was INCOMPLETE and the sweep is what
// found it: vetoing the calm pole left the verdict line under it still reading
// the unvetoed predicate, so "All quiet — you're genuinely set for now" would
// have rendered over three past-due rows anyway. Same fact, three authors in one
// file. A behaviour test reaches the branches it renders; this claim is about
// which predicate each of three branches READS, which is source by nature.
//
// One of the four is a claim about what the fix did NOT do — no `snoozedUntil` is
// written onto a task row — and that one can only ever be a source assertion: it
// pins the absence of the easier, dishonest fix.
// 42 -> 43 on 2026-09-23 for theBrandStringThatIsAlsoAStoredValue.test.js, with
// the reason this ratchet asks for. The product rename swept 17 files, and one
// string could not be renamed: `RSVP_METHODS` renders as an <option> whose text
// IS the value written to `client.rsvpMethod`, so changing it orphans every
// record already saved. The value is now frozen at the old wording and only the
// LABEL is renamed.
//
// The claim is that a specific literal in the source has NOT drifted — an
// absence, and absences are source by nature. An e2e could drive the select and
// read the rendered value attribute, but that proves the option currently
// offered, not that the stored constant is unchanged, and it is the constant
// that existing records match against. The CRA planner shell is also outside the
// hostv2 e2e harness entirely, so standing one up for a frozen surface scheduled
// for deletion would cost more than the claim is worth.
//
// It is a tripwire on a find-and-replace, which is exactly the failure that
// created it: the array reads as pure display copy at the call site, and the
// next person sweeping the brand has no reason to think otherwise. It is deleted
// with the CRA shell.
// ── 43 -> 44 (2026-09-23) ───────────────────────────────────────────────────
// `theDoorThatKeptTheOldName.test.js` reads hostv2/src/HostShellV2.jsx to assert
// the product's OLD name appears nowhere in shipping code outside a comment.
//
// It qualifies under this file's own rule — it asserts file CONTENT, not
// behavior — and the behavior half was written as e2e rather than bolted on
// here: `hostv2/e2e/whatSurvivedTheRetirement.spec.mjs` opens the app and reads
// the rendered body for "the Boss".
//
// WHY BOTH, rather than the e2e alone. The rename shipped with "Ask the Boss"
// live in five host-visible places precisely because the guard that proved it
// read `src/App.js` and matched the two-word product name only — the right check
// against the wrong half of the product. An e2e proves the screens it opens;
// this gate proves the SOURCE, including render sites no spec happens to visit.
// ── 44 -> 45 (2026-09-23) ───────────────────────────────────────────────────
// `engineReachesTheShippingShell.test.js` reads hostv2 source to build the
// IMPORT GRAPH — it parses `hostv2/src/main.jsx` and the modules it reaches, to
// answer whether a library export is reachable from the shipping entry point.
//
// It is the rare case where reading hostv2 as text is the only way. The claim is
// about the SHAPE OF THE GRAPH, not about behavior, so an e2e cannot make it:
// a browser shows what one screen does, and cannot show that nothing anywhere
// calls a function. That question is what let the air-travel invite floor ship
// into a shell nobody uses while its own tests stayed green.
// ── 45 -> 46 (2026-09-23) ───────────────────────────────────────────────────
// `everyBackendRouteHasACaller.test.js` reads hostv2 source to find the URLs the
// shell BUILDS, so it can tell a backend route with a caller from one without.
//
// An e2e cannot carry this claim for the same reason it could not carry the
// library version: a browser shows that one screen works, and can never show
// that NOTHING anywhere calls a route. The subject is the absence of a caller
// across the whole product, which is a fact about source text.
//
// It found kroger.py — 231 lines and three endpoints that no shell has ever
// called.
// ── 46 -> 47 (2026-09-23) ───────────────────────────────────────────────────
// `theClientAndTheRouterAgree.test.js` reads hostv2 source to assert an
// ABSENCE: no store-banner name ("Harris Teeter", "Fred Meyer", "Ralphs") is
// typed into the shell's own code. The family is named once, in
// lib/storePrices, and every surface imports it.
//
// An e2e cannot carry this. A browser shows the sentence a host reads; it
// cannot show that the same list is not written out a second time somewhere
// else in the file — and a second copy is exactly how the offer text and the
// empty-state message come to name different stores.
//
// It earned its keep immediately: the shell HAD a second copy, in a JSX comment
// listing nine banners, and this gate is what found it.
//
// The behaviour half of the same change — that the host is told the coverage
// limit BEFORE typing a ZIP — is deliberately NOT here. It is a claim about
// what renders, and it is driven in hostv2/e2e/threeLayersOfPrice.spec.mjs at
// all seven viewports.
// 47 -> 48 (2026-09-24): theStampCannotOutliveItsData.test.js.
//
// The price-vintage stamp read a hardcoded `PRICE_TABLE_META.asOf` of '2026-01'
// while NONE of the 533 dated price rows it labelled was older than 2026-08-14.
// The fix derives the label from the rows actually rendered, and the regression
// it has to prevent is STRUCTURAL: someone reintroducing a module-scope
// `PRICE_VINTAGE` constant, or re-importing the price table. A browser cannot
// carry that — it shows a month, and a wrong constant that happens to say the
// right month renders identically to a correct derivation.
//
// The behaviour half is deliberately NOT here. That the stamp renders the
// derived month is a claim about what a host reads, and it is driven in
// hostv2/e2e/priceVintageIsDerived.spec.mjs.
// 48 -> 49 on 2026-09-27 for aRowIsNotACover.test.js, with the reason this
// ratchet asks for.
//
// The claim is that no surface in HostShellV2 derives a confirmed count from
// ROSTER ROWS and lets it reach `catererCount`, which counts PLATES. Five
// sites did, and one of them WROTE the row count into the event when the host
// tapped "Match confirmed yeses (N)" — so a host following the app's own
// suggestion would have told her caterer 5 and left two children, who are on
// the roster asking for kids' meals, without one.
//
// Why an e2e cannot carry it: the claim is that NO site does this, and a
// behaviour test only reaches the branches it renders. The five sites sit
// behind different sheets, modes and drift states; the 2026-09-18 entry above
// records exactly this failure — six copies of a rule, a behaviour test
// reaching one. Counting the shape in the source is direct evidence of "none
// remain"; a drive is evidence about the one path it walked.
//
// The gate is also deliberately NOT a ban on row counts. Two readouts pair
// "N confirmed" with "M invited" — rows against rows, describing the roster —
// and the gate asserts those SURVIVE, because converting only the first would
// print "7 confirmed · 8 invited" and read as seven of eight people replying.
//
// The behaviour half is owed and is NOT smuggled in here: that the hero states
// the cover count is a claim about what a host reads, and it belongs in
// hostv2/e2e. It is not written yet — recorded as owed rather than implied.
//
// 49 -> 50, 2026-09-29: nothingIsBelowTheFloor.test.js. It asserts file
// CONTENT, which is the case this baseline is allowed to grow for. styles.css
// declares --t-caption-min "smallest legal type — the 11px floor" and the
// lodging cockpit's tab strip shipped at a raw 10px; the floor had never been
// enforced anywhere, which is why one pixel under it survived to a host
// asking about it.
//
// It cannot be an e2e. A raw value is introduced in SOURCE, and the rule has
// to hold across every breakpoint of every surface — a rendered test would
// have to visit all of them to say the same thing, and would still miss the
// rules that only apply above 1024. The behaviour half (that a host can read
// the words) is covered where it belongs: nothingIsUnreadableInLight.spec.mjs
// walks the rendered page for contrast.
// 50 -> 51, 2026-10-01: aSelectorGroupIsNotAList.test.js. It asserts file
// CONTENT, and uniquely so: the fault it catches is INVISIBLE at runtime.
//
// styles.css floors five phone controls with one selector group ending in
// .counted-caret. Relocating that last member left the list dangling on a
// comma, so the group adopted the next rule as its final selector and
// .chip/.mini/.lc-door/.lens silently lost their phone floor. CSS accepts
// this — the mangled group is valid — and nothing errored.
//
// IT CANNOT BE AN E2E, and I checked rather than assumed: the rendered floor
// gate (nothingPressableIsUnderTheFloor) did NOT catch it, because those four
// controls still measured over the floor via their ::after expander. The only
// runtime symptom was a vendor-card height assertion 1,700 lines away going
// from 2022/2022 to 1976/1969 — a real failure, but one that names neither
// the cause nor the file. Group membership is a fact about the source, so the
// source is where it is checked.
// 51 -> 52 (2026-10-03): theNameOutsideTheApp.test.js.
//
// IT CANNOT BE AN E2E, and the reason is unusually clean. It asserts the
// <title> in hostv2/index.html — a STATIC string that exists only before
// React boots. The app sets document.title on mount, so by the time any e2e
// could read it the value under test has already been overwritten. The thing
// is literally unobservable at runtime.
//
// It earns its place: ten days after a rename that swept 17 files and gave
// the name an owner in lib/brand.js, production still introduced itself as
// the competitor in its title tag, its manifest, its home-screen label and
// across the sales page. brand.js is a JS module and cannot reach a <title>
// or a JSON manifest, so the rename was complete everywhere its instrument
// could see — and blind to the half a buyer sees first.
// 52 -> 53 (2026-10-07): oneLabelMapForTheAreas.test.js.
//
// IT CANNOT BE AN E2E, and the fault's whole history is the proof. C3 claimed
// to have hoisted the engine-id -> host-copy map to module scope. It had not:
// the original in-render map survived and a SECOND copy was added, so the
// bundle carried "Where it happens" twice. The two agreed on every shared key,
// which is exactly why nothing looked wrong — two maps that agree render
// identically, so no rendered assertion can tell one from two.
//
// CHECKED, NOT ASSUMED: `thePlanPartsReadAsEnglish.spec.mjs` is the rendered
// gate for this surface and it was GREEN across the full matrix at 2218a203
// with the duplicate present. It reads the plan-parts list, which used the
// module map; the chip row 300 lines away used the in-render copy, and that
// copy was three keys short — so `lodging`, `budget` and `moment` fell through
// to capitalized raw ids on a surface the e2e does not visit. The runtime
// symptom was real and on a different screen from the gate.
//
// "How many of a thing exist in a file" is a fact about the source. Coverage
// of the surviving map against the engine's own id census is checked here too,
// in the same breath, because a single map that misses an id is the identical
// defect arriving by the other road.
// 53 -> 54 (2026-10-13): thePriceIsNotTheBrowsersToSend.test.js.
//
// IT CANNOT BE AN E2E, for two independent reasons, and the first is the
// cleaner one: THE CLAIM IS AN ABSENCE. The defect it guards was the hostv2
// pass sheet calling
//
//     createCheckoutSession({ amountCents: 3900, feeId: 'one-event-pass-' + id })
//
// — gap #3 of the 2026-10-03 checkout-readiness audit, shipped in the shell:
// the PRICE came from the browser, so a buyer who edited the bundle paid one
// cent for the same entitlement. The fix routes the sheet at
// `create-pass-session`, whose request model has no price field at all. What
// has to stay true is that no amount is ever posted and that
// `createCheckoutSession` — the helper that accepts one, still correct in
// App.js where a planner sets their own fee — is not even imported here. "This
// argument is not present" and "this import is not present" are facts about the
// source. A rendered assertion cannot observe a field that is not sent.
//
// The second reason is that the surface is unreachable: billing is DORMANT
// (`isBillingLive()` false, `REACT_APP_BILLING_LIVE` unset), so the sheet
// renders its honest "free while in preview" state and the checkout button does
// not exist for an e2e to press. A test that waits for D-2 to flip a flag
// before it can fail is not a guard.
//
// The same file's assertions about the paid-return handler are the same kind of
// claim: that the legacy `?stripe_paid=1` branch is NOT DELETED (a Stripe
// receipt email is permanent, and the handler's own copy tells people to reopen
// the app from it), and that the single `passPurchased: true` write lives
// inside the one helper both confirmed paths call. "How many of a thing exist,
// and inside what" is the fact `oneLabelMapForTheAreas` was admitted for.
//
// ── 54 → 55 (2026-10-19, Sprint 0.5 Decision 1) ─────────────────────────────
//
// `theHeadcountHasOneCanonicalReader.test.js`. It makes no behaviour claim and
// could not: it asserts WHICH FILES read the raw headcount field, which is a
// fact about the source and nothing else. An e2e cannot observe a file's import
// and read patterns, and the shell is one of the 24 classified readers, so the
// sweep has to cross into hostv2/src to be complete.
//
// Admitted for the reason `oneLabelMapForTheAreas` was: "how many of a thing
// exist, and inside what". The thing it guards is consumer #33 — Sprint 0
// classified 29 raw readers in a DOCUMENT, and Sprint 0.5 then found one
// (`vendorAccountability/conflicts.js`) that was offering to write an
// app-invented headcount onto a contracted caterer. A classification that lives
// in prose cannot stop the next one; this moves it into a gate that names the
// canonical readers when it fails.
//
// ── 55 → 56 (2026-10-19, Sprint 0.5 Decision 2) ─────────────────────────────
//
// `theClauseReadersAreNotOptional.test.js`. Same class as the entry above and
// the same reason: it asserts WHICH FILES call `unusedClauses` directly, which
// is a fact about the source. No rendered assertion can observe that a module
// does not import something, and the shell is where the migrated call site
// lives, so the sweep has to read hostv2/src.
//
// It replaces a trap Sprint 0 documented and left open: correctness depended on
// every caller remembering `opts.alsoDerives`, and forgetting it told the host
// her sentence was not understood. The argument is gone; this keeps it gone.
// ── 56 → 57 (2026-10-20, the People redesign's preservation requirement) ────
//
// `theBaselineOutlivesTheRedesign.test.js`, and NOTHING ELSE — verified before
// the bump stood, by applying THIS FILE'S OWN predicate (comment-stripped
// source containing both `readFileSync` and `hostv2`) to two git trees and
// diffing the populations:
//
//     03d5cc4   56 gates    ← the commit this baseline was last green at
//     HEAD      57 gates
//     added:    src/lib/__tests__/theBaselineOutlivesTheRedesign.test.js
//     removed:  (none)
//
// Reproducing 56 EXACTLY at the old commit is what makes the diff worth
// anything: it proves the predicate was reimplemented faithfully rather than
// approximated, so "one file in, none out" is a measurement and not a hope.
// A baseline bump is the easiest place in this repo to smuggle an unrelated
// gate through, and the owner asked for that specifically — this is the proof
// that nothing else rode along.
//
// It asserts file CONTENT on purpose, and the owner requirement it serves is
// why: the pre-redesign Host V2 People surface must stay runnable and
// inspectable throughout the redesign, and git history alone does not count.
//
// What keeps it runnable is that `?people=1` is OPT-IN — absent the flag, the
// default IS the baseline, on the same shell and the same event blob, with no
// Host V3 and no duplicated application. That is a property ONE CHARACTER can
// delete: `=== '1'` becomes `!== '0'` and the baseline stops existing silently,
// with every test still green because they all pass the flag explicitly.
//
// A rendered assertion cannot see that. It can only observe what the flag it
// was given produced — which is exactly the state the edit would preserve. The
// BEHAVIOUR half (with no flag, the redesigned sentences are absent) is covered
// where it belongs, by the negative control in
// hostv2/e2e/thePeopleZoneTellsTheTruth.spec.mjs. This gate holds the
// source-level invariants that make that control meaningful: the flag is
// opt-in, and the legacy body's own markers are still present rather than
// deleted out from under the comparison.
//
// ── 57 → 58 (2026-11-02): src/__tests__/theAuditRunsOnACadence.test.js ──────
// Measured, not counted: the predicate run over origin/main and over this
// branch differs by exactly one file added and none removed — this one.
//
// It matches the predicate by vocabulary, not by reading the shell: it reads
// .github/workflows/dependency-audit.yml (the board's stage-8 condition, an
// audit on a written cadence), and that workflow names its `hostv2` job and
// `hostv2/package-lock.json`. It asserts WORKFLOW content — the schedule, the
// strict audit level on hostv2, the explicit report-only on the CRA tree —
// which is a file-content claim by definition and has no rendered equivalent.
// It never opens a file under hostv2/.
//
// 58 → 59 (11/11/2026): thePassPriceIsTheServersPrice.test.js. It ties every
// "$NN" the host reads for the pass (copy in HostShellV2.jsx, passGate.js and
// sectionDirectory.js) to PASS_AMOUNT_CENTS in the backend — a claim about the
// two files agreeing, which no rendered test can make: e2e runs against a
// mocked backend and never sees the constant Stripe is told to charge.
//
// 59 → 60 (11/16/2026): featureUseIsCounted.test.js. Owner: "add analytics".
// It asserts each new analytics event is FIRED somewhere in the host app and
// is never sent with a name, an email or a body. That is the same kind of claim
// as everyBackendRouteHasACaller: an event defined and never sent is an
// ABSENCE across the whole shell, and no browser run can show that nothing
// anywhere fires it. The behavior half is real e2e:
// hostv2/e2e/featureUseIsCounted.spec.mjs opens the Calendar, adds the plan to
// a calendar, and reads the recorded events (kind only) from the dev tap.
//
// 60 → 61 (11/18/2026): theWebkitImageMatchesTheLock.test.js. It reads
// hostv2/package-lock.json, not hostv2 source: the claim is that the WebKit CI
// job's Playwright image tag equals the locked @playwright/test version. That
// is two files agreeing, a config fact no browser run can check — a mismatch
// shows up only as a CI failure ("Executable doesn't exist"), after the push.
//
// 61 → 62 (11/20/2026): policyPublishRefusesDrafts.test.js. It reads
// hostv2/public/legal/*.html, the static policy pages, not hostv2 source: the
// claim is that each committed page is byte-for-byte what
// scripts/publish-policies.mjs builds from docs/legal/. That is two files
// agreeing, and no browser run can see a draft edited without republishing.
//
// 62 → 63 (11/21/2026): eventDatesAreOneSource.test.js. Owner: "Make sure
// dates are single source", and the census was asked for by name. It asserts
// file CONTENT — that no patchEvent call in hostv2/src writes `date` or
// `endDate` except through lib/eventDates — which is a structural claim no
// browser run can see: a second date writer renders exactly like the first.
// The behavior half (range set once, nothing re-asks) is the e2e
// aMultiDayTripIsHeardAtCreation.spec.mjs.
//
// 63 → 64 (11/22/2026): aPlusOneIsEveryoneTheyBring.test.js. Owner: "Single
// sources not duplicative sources." It asserts file CONTENT — that no reader
// in hostv2/src re-derives the plus-one count as one-per-row instead of
// calling lib/plusOneCount — a structural claim no browser run can see: a
// second copy renders exactly like the first until the data has a "+3". The
// behavior half is the e2e aPlusOneRowSaysWhoItBrings.spec.mjs.
// 65 on 11/22/2026: moneySaysWhatItRestsOn.test.js asserts file CONTENT — no
// shell string places Captain White's at the Maine Ave Fish Market (it reads
// CRAB_REFERENCE_MARKET), and the budget proposal's lit button reads
// budgetProposalCta, whose behavior is unit-tested in the same file.
// 65 → 67 (11/22/2026, #235), two gates on file CONTENT, and the behavior
// claims of the same batch moved to e2e instead (the ruled food card's
// headline, the spread link's "1 item", the reply counts: theFoodAskSaysItOnce,
// aGuestAsksTheHost, familySeesThePlanReadOnly):
//   aWarningLineWearsHoney.test.js: no warning paragraph in hostv2/src colors
//   itself with --warn inline, and `.warn-note` reads the honey tokens. A
//   structural claim: a new orange paragraph renders fine until someone opens
//   dark mode, which is how a dozen survived #231.
//   sourceMapsStayOffThePage.test.js: it runs pages-from-source.yml's own steps
//   against a fixture tree (maps stripped, upload no-ops without a token) and
//   reads the job graph. It is counted because its fixture paths name
//   build/hostv2; no browser run can see a deploy workflow.
// 67 → 69 (11/23/2026, six root causes): two gates on file CONTENT, each a
// structural claim no browser run can see:
//   everyStepDeclaresItsTarget.test.js: the shell's wiredKind is the lib's
//   editorKindFor and reads no title (the behavior is the lib's, tested over
//   every playbook; the gate pins that the shell keeps no second copy).
//   aSettledAskSurvivesAReload.test.js: the shell holds no useState copy of
//   "settled" and the queue reads lib/settledAsks (behavior: vitest
//   aSettleIsSavedWithTheEvent + the jest census).
// 69 → 70 (same day, cause 4): oneRuleForWhereSheLands.test.js pins that the
// shell's first stage, a switch and opening a plan read lib/landingStage, and
// that the reveal and Create carry the two ruled buttons (the behavior is the
// e2e anUnsavedPlanSurvivesAReload).
// 70 → 71 (same day, cause 3): oneNumberOneReader.test.js pins that the shell
// prints parts handled, the money room and "confirmed" through the readers.
// 71 → 72 (same day, cause 6): nothingGoesOutWithAPlaceholder.test.js pins that the
// shell names from her words and that the helper, vendor and family paths ask
// lib/outwardReady (the behavior is the lib's, tested over every playbook).
// 72 → 73 (11/24/2026, cohesion batch A): theHostNeverReadsRunOfShow.test.js
// parses hostv2/src for WORDS (owner: "Host doesn't use run of show
// language"). A vocabulary census, not a behavior claim; what the host sees
// is the e2e hostWordsOnEveryStage sweep, reading the same hostWords.json.
// 73 → 74 (11/30/2026, type parity follow-up): noCapitalsInTheShell.test.js
// reads styles.css and hostv2/src for capitals (text-transform:uppercase,
// inline textTransform, labels typed in capitals). A content census of rules
// and strings, not a behavior claim; what the host sees is the e2e
// typeParity walk, which reads rendered text on every stage and section.
// 74 → 75 (12/3/2026, policy facts): thePoliciesDescribeTheApp.test.js reads
// the published policy pages in hostv2/public/legal/ (static HTML built from
// docs/legal/*_DRAFT.md, no app code) for the facts the owner had corrected.
// The pages ARE the content; there is no behavior to run.
// 75 → 76 (12/3/2026, security contact): aSecurityProblemHasAPlaceToGo.test.js
// reads hostv2/public/legal/security.html, a static page built from
// docs/legal/SECURITY_POLICY_DRAFT.md with no app code in it. The page IS the
// content. (policy-facts takes the same step for thePoliciesDescribeTheApp;
// whichever merges second makes it 76.)
// 76 → 77 (12/4/2026, owner's iPad: signed in, told to sign in):
// aSignedInHostIsToldTheRealCause.test.js sweeps every supabase sign-out call
// in both apps for scope: 'local'. The claim is about EVERY call site,
// including ones no e2e reaches (the account-deleted path), so the source is
// the evidence. Its behavior halves (the send gate, authedFetch) run in jest.
// 77 → 79 (12/11/2026, invite stocks and title foil): theStockColors.test.js
// and theInviteTitleFoil.test.js read hostv2 source. The claims are about FILE
// CONTENT: every palette row has its tile files and CSS lines, and the title
// foil's gradient carries a solid-color fallback with no blend modes or
// filters. The rendered behavior is covered by the hostv2 e2e specs
// (aStockIsDrawnFromItsTile, theInviteCopyIsSolidInk).
// 79 → 92 (12/24/2026, measured 92 by this test's own count; 12 files added since 1475b1bc3, and 1 (cueActionCoverage,
// which already existed then) became a gate later). Each was
// reviewed and kept (Opus); one line per file, why a source read is the evidence:
//  · aCoveredRiskSaysWhatItRestsOn: every writer of a covered risk goes through riskCover.coverRiskPatch; "every call site" is a source claim.
//  · aTripVenueAskIsYourStay: pins the trip ask's heading and why-line words in the shell source; the render is in the venue e2e.
//  · answerLabelOneSource: no rendered key spells the "Answer the N questions" shape itself; a one-writer claim about source.
//  · corpusTotalsLiveInOnePlace: no suite carries a bare corpus total; counts files for a pattern.
//  · engineStepPartsOneList: the engine's parts list and the hero's list agree; reads both sources (drift check).
//  · retailers: the link lists and the shell read the one retailer table; a one-reader claim about source.
//  · theMealsOutReachTheBudget: Budget reads tripMealsPlanned rather than its own copy; wiring, with the behavior half in jest.
//  · theRestaurantBandHasOneHome: the restaurant band is written once (RESTAURANT_DINNER) and every sentence reads it.
//  · theVenueKindHasOneReader: no second reader of the venue kind; counts comparisons in source.
//  · cueActionCoverage: WEAK. One line pins a shell fallback that belongs in an e2e; kept until that e2e exists.
//  · thePassCopyIsHonest: P4 and P9 are file content; P6 is also covered by hostv2/e2e/thePassCopyIsHonest.spec.mjs:110 (both kept).
//  · jestAliasMatchesVite: the "@app" alias in vite.config.js and package.json agree; two config files, no behavior to run.
//  · airlineLogos: every file the hostv2/public/airline-logos manifest lists exists; file existence, no behavior.
//  · noHandRolledClockReading: scans hostv2/src and src/lib for a hand-rolled stored-time reader (a digits-only regex, or split(':') then Number) so every stored time goes through lib/clock.js; a one-reader claim about source, shrink-only exceptions (owner raised 92 -> 93 on 12/24/2026).
//  · sentryScrubsGuestLinks: one Sentry importer and every link parameter the app reads is classified; absence claims about the whole source tree, which no run of the app can show (owner raised 93 -> 94 on 12/25/2026).
//  · theBatch4ReviewFixes: nothing outside lib/offState and lib/calledOff reads `calledOff` to decide a plan is off (review fix 9, W9's "one reader"); an absence claim over src and hostv2/src, the behavior half in sheCanCallItOff (94 -> 95 on 1/1/2027).
const MAX_HOSTV2_TEXT_GATES = 95;

const walk = (d, out = []) => {
  if (!fs.existsSync(d)) return out;
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    if (e.name === 'node_modules' || e.name.startsWith('.')) continue;
    const p = path.join(d, e.name);
    e.isDirectory() ? walk(p, out) : out.push(p);
  }
  return out;
};

// THIS FILE EXCLUDES ITSELF, and it found that out the hard way: the first run
// reported 37 against a baseline of 36 because the ratchet reads files and says
// "hostv2", so it counted itself. That is a good sign — the sweep is real — but
// a meta-gate ON the gates is not one OF them.
//
// Excluded by exact path, not by a name pattern: a pattern like /ratchet/ would
// be a hole anyone could step through by naming a file well.
const SELF = path.join(ROOT, 'src', 'lib', '__tests__', 'textGateRatchet.test.js');

const hostv2TextGates = () => walk(path.join(ROOT, 'src'))
  .filter((f) => f.endsWith('.test.js'))
  .filter((f) => f !== SELF)
  .filter((f) => {
    // ── COMMENTS ARE NOT GATES (2026-09-23) ────────────────────────────────
    // The sweep asks "does this file read hostv2 SOURCE". A file that merely
    // MENTIONS hostv2 in prose does not, and counting it inflates the number
    // this ratchet exists to make meaningful.
    //
    // It surfaced on `releaseProfiles.test.js`, which reads a GitHub workflow
    // YAML and never touches a hostv2 file — it tripped on one word in one
    // comment. That is the same mistake this file made about ITSELF on its
    // first run, recorded twenty lines above; the fix was an exclusion, which
    // worked for one file and not for the class.
    //
    // A ratchet bumped for non-reasons stops being a signal, so the heuristic
    // is narrowed instead: strip comments, then ask. Every genuine gate reads
    // hostv2 in CODE, so none is lost — the premise test below is what proves
    // the population did not collapse.
    const s = fs.readFileSync(f, 'utf8')
      .replace(/\/\*[\s\S]*?\*\//g, ' ')
      .replace(/^\s*\/\/.*$/gm, ' ');
    return s.includes('readFileSync') && s.includes('hostv2');
  });

describe('text gates on hostv2 do not grow silently', () => {
  test('the sweep finds the known population — the probe is real', () => {
    // A broken sweep returning 0 would pass the ratchet forever.
    expect(hostv2TextGates().length).toBeGreaterThan(20);
  });

  test('no new source-text gate on hostv2 without bumping the baseline', () => {
    const found = hostv2TextGates().map((f) => path.relative(ROOT, f));
    if (found.length > MAX_HOSTV2_TEXT_GATES) {
      // Name them, so the author does not have to go hunting.
      throw new Error(
        `${found.length} hostv2 text gates, baseline ${MAX_HOSTV2_TEXT_GATES}.\n`
        + 'jest CANNOT execute hostv2, so these cannot catch a parse error or a\n'
        + 'runtime composition. If the new one makes a BEHAVIOR claim, write an\n'
        + 'e2e in hostv2/e2e/ instead. If it genuinely asserts file CONTENT,\n'
        + 'raise MAX_HOSTV2_TEXT_GATES and say why in the log above it.\n\n'
        + found.join('\n'),
      );
    }
    expect(found.length).toBeLessThanOrEqual(MAX_HOSTV2_TEXT_GATES);
  });

  test('the seam exists, so a text gate is never the ONLY option', () => {
    // The ratchet is only fair while an alternative is actually available.
    const seam = path.join(ROOT, 'hostv2', 'test');
    expect(fs.existsSync(seam)).toBe(true);
    expect(walk(seam).filter((f) => f.endsWith('.test.mjs')).length).toBeGreaterThan(0);
  });
});
