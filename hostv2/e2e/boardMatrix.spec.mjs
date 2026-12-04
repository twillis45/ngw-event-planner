// ─── LAYER-2 BOARD MATRIX — the browser checks no unit test can make ─────────
// The process ask (2026-07-22): a repeatable harness that finds the classes the
// host kept reporting by eye. Four probes per seeded state, real browser, built
// bundle, fresh context per test (the user's browser/storage never touched):
//
//   1. LOOP-ADVANCE (the W14/W14b class, "no next step after selection"):
//      tap the hero's first actionable control → the board MUST move — the hero
//      changes, or a receipt fires and the ask dissolves. A tap that leaves the
//      same screen standing is a dead-end and fails here.
//   2. DISPLAY LINT (W1/W5 class): headings/buttons/labels carry no internal
//      ids, no undefined/NaN leaks, no label truncated through a parenthetical.
//   3. PINNED GEOMETRY + SCROLL-END REACHABILITY (W2/W3/W10 class): at real
//      scroll-end, visible pinned layers don't overlap and the last content row
//      clears them.
//   4. FOLD PEEK (W9 class): on future-event ask screens the see-all pull
//      handle intersects the first viewport.
import { test, expect, settled, openSectionByName, openPartMore, dateIn } from './fixtures.mjs';

const COI_PATCH = {
  vendors: [
    { id: 'tdv-v1', name: 'Ironwood Room', category: 'Venue', status: 'Confirmed', cost: 2200, depositAmt: 600, depositPaid: true, balancePaid: true, contractSigned: true, arrivalTime: '3:00 PM', coiStatus: 'received', coiVerified: true },
    { id: 'tdv-v2', name: 'TSW Catering', category: 'Catering', status: 'Deposit Paid', cost: 4200, depositAmt: 800, depositPaid: true, balancePaid: false, contractSigned: true, arrivalTime: '4:00 PM', coiStatus: 'received', coiVerified: false },
  ],
};

// The seeded states — the same roster the live drives used. Weather is staged
// deterministically for the outdoor T-2 event via route interception.
// A DAY-OF EVENT HAS A VENUE (2026-09-02). Seeded without one, readiness
// correctly ranks "enter your venue" above everything the date changes — so
// the day-of hero was a FIELD, the loop-advance probe found nothing to settle,
// and the highest-stakes screen in the product was excluded from the probe
// built for it. Measured both ways: with a venue the same state renders a real
// decision ask with an unsettled option; without one it does not.
//
// That was a fixture artifact wearing a product defect's clothes, and the
// first fix declared it noSettle — which would have excluded day-of from this
// probe permanently. Revert by deleting the two venue keys.
const VENUE = { venue: 'The Ironwood Room', venueCity: 'Annapolis, MD' };
const DAY_OF_PATCH = { date: dateIn(0), ...VENUE };

const STATES = [
  // noSettle carries a REASON, never a bare true. A declaration without one is
  // a silencer wearing a flag's clothes, and this guard exists precisely
  // because silence was being scored as a pass.
  { id: 'test-two-days', label: 'Game Night DAY-OF (elegant ask)', weather: false, future: true, patch: DAY_OF_PATCH, stateKey: 'day-of' },
  { id: 'test-two-days',           label: 'Game Night T-2 (outdoor, weather)', weather: true,  future: true, patch: VENUE },
  { id: 'test-day-before-vendors', label: 'Dinner T-1 (vendors, COI unverified)', weather: false, future: true, patch: COI_PATCH },
  // T-3 MEANS T-3. The seeded date was hardcoded to Jul 25 and had drifted 39
  // days into the PAST, so this state rendered no ask, no all-clear and no
  // cards at all — and that was reported as "the solemn path suppresses the
  // ask", which is false. A future repast renders a real decision hero:
  // measured at T-3 (1 unsettled option) and T-10 ("What you're serving · 2
  // open — the heart of a repast"). The solemn path works.
  //
  // Third fixture-drift finding in a row, same shape each time: a state's
  // LABEL claims something its data no longer is. See the guard below.
  // noChecklist: the seed has no checklist drafted, so the checklist page's
  // next-step CTA is "Draft my checklist from the playbook" (measured 12/4/2026).
  { id: 'ev-x-repast',             label: 'Repast T-3 (solemn)',               weather: false, future: true,
    patch: { date: dateIn(3) }, noChecklist: true },
  // noSettle: a state that legitimately has nothing to settle in place, so a
  // zero-step walk is the correct outcome rather than a missing one. A PAST
  // event has no decisions left to make. Every other state must produce at
  // least one settle or fail — see the walk's tail.
  { id: 'ev-x-graduation',         label: 'Graduation (past)',                 weather: false, future: false,
    noSettle: 'a past event has no decisions left to make.' },
  { id: 'ev-x-wanda',              label: 'Wanda far-out',                     weather: false, future: true },
];

const LINT = [
  { name: 'internal-id',   re: /\b(?:ev|tdv|trr|pbt?)-[a-z0-9][a-z0-9-]*\b|\bv-[a-z0-9]{6,}\b/i },
  { name: 'undefined-leak', re: /\bundefined\b|\bNaN\b|\[object Object\]/ },
];
const unbalanced = (s) => {
  let d = 0;
  for (const c of s) { if (c === '(') d++; else if (c === ')') d = Math.max(0, d - 1); }
  return d !== 0;
};


// ─── WHY SOME OF THESE RUN ON TWO GEOMETRIES AND NOT SIX ────────────────────
//
// Measured 2026-08-17 over a full matrix: this file was 1230s of the suite's
// 1689s — 73% — and ONE test in it, the decisions sweep, was 904s of that. 54%
// of the whole matrix was a single behavioral test re-running across six
// viewports.
//
// The split is by what a test actually asserts, not by convenience:
//   GEOMETRY  (pinned geometry + scroll-end reachability, fold peek) measure
//             rendered boxes and MUST run on every viewport — they are the
//             reason the six projects exist.
//   BEHAVIOR (decisions sweep, checklist CTA, display lint, loop-advance) ask
//             "does the row open its editor", "does this CTA land somewhere
//             real", "is there machinery in the copy". None of that changes
//             between 768 and 1024 wide.
//
// Two, not one: 1280 is where the shell stops being a phone silhouette and the
// responsive canvases switch on (see the `desktop` project note in the config),
// so a phone and a desktop are genuinely different code paths for a behavior
// test. The four middle widths were buying repeat results at ~10 minutes a run.
const BEHAVIOUR_GEOMETRIES = ['mobile', 'desktop'];
const behaviourOnly = (testInfo) =>
  test.skip(!BEHAVIOUR_GEOMETRIES.includes(testInfo.project.name),
    `[scope] behavior test — runs on ${BEHAVIOUR_GEOMETRIES.join(' + ')} only (see the note above; this file was 73% of the matrix)`);

const stageWeather = async (page) => {
  const iso = dateIn(2);
  const noon = new Date(iso + 'T12:00:00');
  const hourly = [];
  for (let h = 8; h < 22; h++) {
    const t = new Date(iso + 'T00:00:00'); t.setHours(h);
    hourly.push({ dt: Math.floor(t.getTime() / 1000), pop: h >= 14 && h < 18 ? 0.85 : 0.1, weather: [{ main: h >= 14 && h < 18 ? 'Rain' : 'Clouds' }] });
  }
  await page.route('**/api/weather/geocode**', r => r.fulfill({ json: { result: { lat: 39.11, lon: -76.55 } } }));
  await page.route('**/api/weather/onecall**', r => r.fulfill({ json: {
    timezone_offset: -noon.getTimezoneOffset() * 60,
    daily: [{ dt: Math.floor(noon.getTime() / 1000), pop: 0.8, weather: [{ main: 'Rain', description: 'heavy rain', icon: '10d' }], temp: { min: 62, max: 74 } }],
    hourly,
  } }));
};

const boot = async (page, state, query = '?elegant=1') => {
  if (state.weather) await stageWeather(page);
  await page.addInitScript(([id, patch]) => {
    localStorage.setItem('ngw-hostv2-last-event', id);
    if (patch) localStorage.setItem('ngw-hostv2-patch-' + id, JSON.stringify(patch));
    // The gate Date.parse()s this — an epoch-millis string parses NaN and the
    // FULL splash plays over every probe (found by elementFromPoint debugging).
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1');
    localStorage.setItem('ngw-v2-welcomed', '1');
  }, [state.id, state.patch || null]);
  await page.goto(query);
  await settled(page);
};

// ─── A DATED LABEL IS A CLAIM (2026-09-02) ─────────────────────────────────
// Three states in this file have now been found describing data they no longer
// had: day-of with no venue, T-2 with no venue, and a "T-3" repast that was 39
// days past. A hardcoded date does not stay T-3; it becomes T-3, then T+1, then
// a past event, and the state quietly stops testing what it names.
test('every dated state actually sits where its label says', async ({ page }) => {
  // MEASURE WHAT THE APP DISPLAYS, not what the fixture declares. The first
  // cut asserted that a dated state carried a date patch — and flagged T-2 and
  // T-1, which are CORRECT: their seeds are already date-relative, so they need
  // no patch. Requiring the patch tested the fixture's shape instead of its
  // truth, and would have been "fixed" by adding redundant patches.
  //
  // What actually rotted was a HARDCODED date: the repast was seeded Jul 25 and
  // had drifted 39 days into the past while still labeled T-3, so it rendered
  // no ask at all and that was reported as a solemn-path defect. The horizon
  // the app puts on screen is the thing to assert.
  const bad = [];
  for (const s of STATES) {
    const m = /\bT-(\d+)\b/.exec(s.label);
    const wantsDayOf = /DAY-OF/i.test(s.label);
    if (!m && !wantsDayOf) continue;
    await boot(page, s);
    // Read the EYEBROW, not the page. A body-wide scan returned 0 for two
    // correct states because the word "TODAY" appears elsewhere on the screen —
    // measuring the container instead of the artifact, which is the mistake
    // this file keeps recording.
    const shown = await page.evaluate(() => {
      // A tall iPad prints the same urgency in its header (11/22/2026).
      const el = document.querySelector('.eb-text') || document.querySelector('[data-tt-urgency]');
      const t = (el ? el.textContent : '').replace(/\s+/g, ' ').trim();
      if (!t) return null;
      const past = /(\d+)\s*DAYS?\s+AGO/i.exec(t);
      if (past) return -Number(past[1]);
      if (/^TODAY\b/i.test(t)) return 0;
      const fut = /^(\d+)\s*DAYS?\b/i.exec(t);
      return fut ? Number(fut[1]) : null;
    });
    const want = wantsDayOf ? 0 : Number(m[1]);
    if (shown === null) { bad.push(`${s.label}: no horizon rendered — cannot verify the label`); continue; }
    // One day of slack: the app rounds, and a run straddling midnight is not a defect.
    if (Math.abs(shown - want) > 1) bad.push(`${s.label}: label says ${want} days out, the app shows ${shown}`);
  }
  expect(bad).toEqual([]);
});

for (const state of STATES) {
  test.describe(state.label, () => {
    test('display lint — no machinery in visible copy', async ({ page }) => {
      behaviourOnly(test.info());
      await boot(page, state);
      const strings = await page.$$eval('h1, h2, h3, button, .decopt-name, .nb-title, .qt, .of, .eb-text',
        els => els.map(e => (e.innerText || '').trim()).filter(Boolean));
      const dirty = [];
      for (const s of strings) {
        for (const rule of LINT) if (rule.re.test(s)) dirty.push(`[${rule.name}] "${s.slice(0, 90)}"`);
        if (unbalanced(s)) dirty.push(`[unbalanced-paren] "${s.slice(0, 90)}"`);
      }
      expect(dirty).toEqual([]);
    });

    test('loop-advance — settles walk the queue without stalling', async ({ page }) => {
      behaviourOnly(test.info());
      // THE CEILING WAS UNDER THE MEASURED COST (WebKit full run 4, 11/17/2026).
      // Eight settles, each with fixed 900 + 400 ms reads, measured locally at
      // 24.3 s (Chromium) and 25.1 s (WebKit) for Game Night day-of and ~24 s
      // for Dinner T-1, against the 30 s default; CI's slower WebKit runner went
      // over twice in a row. Not a hang: every step advanced. 75 s is ~3x the
      // measured cost and still a hang detector. Raise only against a new
      // measurement (same rule as shellParses.test.mjs, 11/2).
      test.setTimeout(75_000);
      await boot(page, state);
      // WALK THE QUEUE (Up-Next #2): repeatedly take the hero's first in-place
      // settle (.decopt row or .cta.stay) and require the board to MOVE each
      // time — the ask rolls, the panel recomposes, or a sheet opens (which we
      // close and continue). A tap that changes nothing is a dead-end and fails.
      // Mutations live in this test's own fresh context only.
      // Bounded reads: an absent element (usually #sheet-title) must resolve
      // in a beat, not wait out the default 30s locator timeout.
      const read = (sel) => page.locator(sel).first().innerText({ timeout: 400 }).catch(() => '');
      // The decision panel (article) sits OUTSIDE .hzone — a chosen-badge move
      // is a real change and must be visible to the snapshot.
      const snap = async () => [await read('h2'), await read('.hzone'), await read('article'), await read('#sheet-title')].join('§');
      // WAIT FOR THE ASK BEFORE CONCLUDING IT IS ABSENT (2026-09-02).
      // This guard throws when it finds nothing to settle — which makes "not
      // there" and "not there YET" the same observation. It passed on this
      // machine and failed in CI in 1.9s, too fast to have waited for
      // anything: a slower runner had not painted the hero when the walk
      // started, and a race reported itself as a dead end.
      //
      // A bounded wait, and deliberately NOT an assertion: if the ask genuinely
      // never appears, the walk below still finds zero and the real finding
      // still fires with the state named. This only removes the timing from it.
      await page.locator('.decopt:visible, .cta.stay:visible').first()
        .waitFor({ state: 'visible', timeout: 8000 }).catch(() => {});

      let steps = 0;
      for (let i = 0; i < 8; i++) {
        // Only board-level settles — never controls inside an open sheet or the
        // weather pill (their flows are their own).
        // Skip rows already marked chosen — re-tapping a settled value fires a
        // receipt but legitimately re-renders nothing; the dead-end class is an
        // UNSETTLED control that changes nothing.
        // THE HERO'S OWN ACTION COUNTS. The selector matched `.decopt` and
        // `.cta.stay` only, so a hero whose ask is task-shaped — day-of renders
        // one, with a single `.cta` reading "Decide" — looked like a dead end
        // while being perfectly settleable. The property under test is "settles
        // walk the queue without stalling", and Decide is a settle.
        //
        // Scoped to `.hero-card .cta` rather than every `.cta` on the page: the
        // hero's primary action is the queue's next step, and a page-wide match
        // would start clicking navigation.
        const control = page.locator(
          // On the new shell (the default since 12/1/2026) the hero draws its
          // one button into the shell's action slot, [data-shell-cta], beside
          // the question: the same act (oneLitButtonOnTheBoard).
          '.decopt:visible:not(:has-text("chosen")), .cta.stay:visible, .hero-card .cta:visible, [data-shell-cta] .cta:visible',
        ).first();
        if (await control.count() === 0) break;
        const inOverlay = await control.evaluate(el => !!el.closest('.sheet, .wxpill')).catch(() => true);
        if (inOverlay) break;
        const before = await snap();
        // A receipt toast can briefly overlay the next control — transient
        // chrome, not occlusion. Bounded click; a control that stays
        // unclickable IS a finding.
        try { await control.click({ timeout: 5000 }); }
        catch (e) { throw new Error(`settle #${i + 1} unclickable (covered?): ` + String(e).slice(0, 120)); }
        await page.waitForTimeout(900);
        const after = await snap();
        expect(after !== before, `settle #${i + 1} changed nothing (dead-end)`).toBe(true);
        steps++;
        // A settle that opened a sheet advanced the flow — close it and walk on.
        const closer = page.locator('.sheet-done:visible');
        if (await closer.count() > 0) { await closer.first().click({ timeout: 800 }).catch(() => {}); await page.waitForTimeout(400); }
        // Let the receipt toast clear before the next tap targets anything.
        await page.locator('.toast.on').waitFor({ state: 'hidden', timeout: 7000 }).catch(() => {});
      }
      // ── SILENCE WAS BEING SCORED AS A PASS (2026-09-02, skip census) ────
      // This used to `test.skip(true)` whenever the walk found nothing to
      // settle. A skip is indistinguishable from a pass in a summary line, so
      // the probe this whole file exists for — the W14 "no next step after
      // selection" class — reported nothing on FOUR of six states, including
      // the DAY-OF ask, which is the highest-stakes screen in the product and
      // the one a host is standing in a room using.
      //
      // On a state that should have something to settle, finding nothing IS
      // the finding. Only states declared noSettle may walk zero steps.
      if (steps === 0) {
        // A declaration must say WHY. `noSettle: true` is refused on purpose:
        // the whole point of inverting this guard was that a bare skip is
        // indistinguishable from a pass, and a bare boolean is the same thing
        // one layer up.
        if (typeof state.noSettle === 'string' && state.noSettle.length > 20) return;
        if (state.noSettle) {
          throw new Error(`"${state.label}" declares noSettle without a reason. `
            + 'Give it the measured reason, or the declaration is a silencer.');
        }
        // REPORT WHAT WAS ON SCREEN, not merely that nothing was found. This
        // failed in CI and passed on this machine three times running, and each
        // reproduction attempt was a guess — the env, then .env.local, then a
        // timing race — because the message carried no evidence. A check that
        // says only "absent" makes every diagnosis a hypothesis.
        const seen = await page.evaluate(() => {
          const vis = (e) => e && e.offsetParent !== null;
          const q = (sel) => [...document.querySelectorAll(sel)];
          const hero = document.querySelector('.hero-card');
          return {
            horizon: (document.querySelector('.eb-text')?.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 40),
            heroPresent: !!hero,
            heroText: (hero?.innerText || '').replace(/\s+/g, ' ').slice(0, 120),
            decoptAll: q('.decopt').length,
            decoptVisible: q('.decopt').filter(vis).length,
            decoptChosen: q('.decopt').filter((e) => /chosen/i.test(e.textContent)).length,
            ctaStay: q('.cta.stay').filter(vis).length,
            cards: q('.card').filter(vis).length,
            sheetOpen: !!document.querySelector('.sheet'),
          };
        }).catch(() => null);
        throw new Error(
          `no in-place settle found on "${state.label}" — either this state has a dead end, `
          + 'or it genuinely has nothing to settle and must be declared in STATES as '
          + 'noSettle: "<the measured reason>" — a string, not true. '
          + `Silence is not a pass.\nON SCREEN: ${JSON.stringify(seen)}`,
        );
      }
    });

    // THE OLD HERO'S LEAD LINE, ONE RELEASE MORE (owner, 12/1/2026). On the new
    // shell the lead under the rows is detail, one tap down (UX_12 §1.4,
    // styles.css .decopts-lead): the pick row says "our pick" and the lit button
    // says the act. Pinned to ?shell=old. New-shell equivalents:
    // theNewShellKeepsEveryFeature :64 ("Go with …") and :80 (our pick), and
    // aQuestionShowsItsAnswers :25.
    test.describe('the old hero (?shell=old)', () => {
      test.use({ shellOld: true });
      test('an option-row hero NAMES THE ACT — measured on the card, not the source', async ({ page }) => {
        // The rendered half of heroNamesTheAct.test.js, and the half that matters.
        // That unit test asserted the SOURCE carried a gate, passed, and shipped a
        // card that named the act nowhere — Wanda renders "our pick" with no
        // assurance sentence, so gating the lead on `proposedOpt` removed the only
        // line telling a host what tapping does.
        //
        // A check that reads the code cannot see what the code renders. This one
        // opens the page and looks.
        behaviourOnly(test.info());
        await boot(page, state);
        const r = await page.evaluate(() => {
          const vis = (e) => e && e.offsetParent !== null;
          const rows = [...document.querySelectorAll('.decopt')].filter(vis);
          if (!rows.length) return { rows: 0 };
          const hero = document.querySelector('.hero-card');
          return {
            rows: rows.length,
            // A SETTLED card is exempt, and scoping it out is the point: the
            // Grandmother finding was about UNSETTLED rows with nothing saying
            // they were answers. Once a row carries "chosen", the card has said
            // which one is in force and the rows are self-evidently the choices.
            // The first cut flagged the settled COI card and would have been
            // "fixed" by adding a line that card does not need.
            settled: rows.some((r) => /chosen/i.test(r.textContent || '')),
            lead: [...document.querySelectorAll('.decopts-lead')].filter(vis).length,
            assurance: /uses our pick/i.test(hero?.innerText || ''),   // "our pick" since 12/3/2026
            heroHead: (hero?.innerText || '').replace(/\s+/g, ' ').slice(0, 90),
          };
        });
        if (!r.rows || r.settled) return;          // no rows, or already settled
        expect(r.lead > 0 || r.assurance,
          `option rows render with neither a lead line nor an assurance — nothing tells the host `
          + `what tapping does. hero: "${r.heroHead}"`).toBe(true);
      });
    });

    test('pinned geometry + scroll-end reachability', async ({ page }) => {
      await boot(page, state);
      // Real wheel scrolls (programmatic scrollTop doesn't flip the
      // IntersectionObserver that raises the pinned stack). Scroll until the
      // scroller is genuinely AT its end — mid-scroll there is always content
      // behind the pinned bar, so the reachability claim only exists at the end.
      const vp = page.viewportSize();
      await page.mouse.move(vp.width / 2, vp.height / 2); // wheel events land at the pointer — put it IN the app
      let atEnd = false;
      // Mobile WebKit has no mouse wheel in Playwright ("Mouse wheel is not
      // supported in mobile WebKit", WebKit full run 11/17/2026). There the same
      // 700px steps go through scrollBy, one per frame, never one jump to the end.
      let wheel = true;
      for (let i = 0; i < 60 && !atEnd; i++) {
        if (wheel) {
          try { await page.mouse.wheel(0, 700); } catch (e) {
            if (!/not supported/i.test(String(e && e.message))) throw e;
            wheel = false;
          }
        }
        if (!wheel) await page.evaluate(() => { const a = document.querySelector('.app'); if (a) a.scrollBy(0, 700); });
        await page.waitForTimeout(70);
        atEnd = await page.evaluate(() => {
          const a = document.querySelector('.app');
          return !a || a.scrollTop + a.clientHeight >= a.scrollHeight - 2;
        });
      }
      expect(atEnd).toBe(true);
      await page.waitForTimeout(600);
      const report = await page.evaluate(() => {
        const vis = (el) => {
          if (!el) return null;
          const cs = getComputedStyle(el);
          if (cs.display === 'none' || Number(cs.opacity) === 0) return null;
          const r = el.getBoundingClientRect();
          return { top: r.top, bottom: r.bottom, left: r.left, right: r.right };
        };
        // PINNED means pinned: on a phone or a tall iPad the weather pill sits
        // inline in the header's date line (.tt-wx-slot) and scrolls away with
        // the page (aTallIPadGetsItsOwnBoard: "nothing floats"), so it is not a
        // layer that can cover content. Counting it read a header 1,400px above
        // the screen as the pinned top (11/26/2026, once indoor-or-outdoor rain
        // began raising the pill).
        const pinnedEl = (sel) => [...document.querySelectorAll(sel)].find((e) => !e.closest('.tt-wx-slot')) || null;
        const layers = ['.next-bar', '.wxpill', '.dock'].map(s => [s, vis(pinnedEl(s))]).filter(([, r]) => r);
        const overlaps = [];
        for (let i = 0; i < layers.length; i++) for (let j = i + 1; j < layers.length; j++) {
          const [na, a] = layers[i], [nb, b] = layers[j];
          const x = a.left < b.right && b.left < a.right, y = a.top < b.bottom && b.top < a.bottom;
          if (x && y) overlaps.push(`${na} × ${nb}`);
        }
        // Scroll-end reachability: the lowest CONTENT edge must clear the
        // highest pinned layer.
        const app = document.querySelector('.app');
        const pinnedTop = Math.min(...layers.map(([, r]) => r.top), Infinity);
        let lowestContent = 0; let lowestEl = null;
        if (app) for (const el of app.querySelectorAll('button, p, h2, h3')) {
          // The pinned overlays' own children are chrome, not content.
          if (el.closest('.next-bar, .dock, .wxpill')) continue;
          const r = el.getBoundingClientRect();
          if (!(r.height > 0 && r.bottom > lowestContent && r.bottom < innerHeight + 4)) continue;
          // ACTUALLY visible: an element clipped inside a collapsed panel
          // (overflow ancestors) reports a rect that spills past its box —
          // hit-test its bottom edge; if the point doesn't land on the element
          // (or a descendant), nothing is really there to occlude.
          const px = (r.left + r.right) / 2, py = r.bottom - 2;
          // CLIPPED? If any overflow-clipping ancestor's box excludes the test
          // point, the element isn't really there (a closed .slidepanel keeps
          // its children's rects while max-height:0 hides them) — skip BEFORE
          // hit-testing, or a coincident pinned layer gets falsely blamed.
          let clipped = false;
          for (let n = el.parentElement; n && n !== document.body; n = n.parentElement) {
            const ov = getComputedStyle(n).overflowY;
            if (ov === 'hidden' || ov === 'clip' || ov === 'auto' || ov === 'scroll') {
              const nr = n.getBoundingClientRect();
              if (py < nr.top || py > nr.bottom) { clipped = true; break; }
            }
          }
          if (clipped) continue;
          const hit = document.elementFromPoint(px, py);
          const hitIsPinned = hit && hit.closest && hit.closest('.next-bar, .dock, .wxpill');
          // Hit on a pinned layer → genuinely occluded: count. Hit elsewhere →
          // covered by non-pinned chrome: skip. Hit on itself → visible.
          if (!hitIsPinned && (!hit || !(el === hit || el.contains(hit)))) continue;
          lowestContent = r.bottom; lowestEl = (el.className || el.tagName) + ': ' + (el.innerText || '').slice(0, 40);
        }
        const afterH = app ? getComputedStyle(app, '::after').height : null;
        return { overlaps, pinnedTop, lowestContent, lowestEl, hasLayers: layers.length > 0,
          scrollTop: app && app.scrollTop, scrollHeight: app && app.scrollHeight, clientHeight: app && app.clientHeight, afterH };
      });
      expect(report.overlaps).toEqual([]);
      if (report.hasLayers && report.lowestContent) {
        expect(report.lowestContent, 'occluded: ' + report.lowestEl + ' · ' + JSON.stringify({ scrollTop: report.scrollTop, scrollHeight: report.scrollHeight, clientHeight: report.clientHeight, afterH: report.afterH })).toBeLessThanOrEqual(report.pinnedTop + 1);
      }
    });

    if (state.future) {
      // Routing-audit adds (2026-07-27, queue item ⑥). The nav-layer unit gate
      // proves every route RESOLVES; these two prove the interaction layer in a
      // real browser — rows actually open their editors, and a checklist CTA
      // lands a sheet instead of dying under a fall-through.
      test('decisions sheet — every unsettled row opens its editor', async ({ page }) => {
        test.setTimeout(90_000);
        behaviourOnly(test.info());
        await boot(page, state);
        // Deterministic nav through whichever section door this viewport has.
        await openSectionByName(page, 'Calls to make', { timeout: 5000 });
        // Calls to make is a part page (the default since 12/1/2026); every
        // call's own editor is on ⋯ "Every call on one page". No-op on ?parts=old.
        await openPartMore(page, 'calls', 'Every call on one page', { timeout: 5000 });
        await expect(page.locator('#sheet-title')).toHaveText('Calls to make', { timeout: 5000 });
        const sheet = page.locator('.sheet').last();
        const read = () => sheet.innerText({ timeout: 1000 }).catch(() => '');
        // Sweep the sheet's row-level controls: each tap must CHANGE the sheet
        // (editor opens, chosen badge moves, row recomposes). Same chosen-row
        // exemption as loop-advance — a settled value re-render is legit-static.
        let swept = 0;
        for (let i = 0; i < 6; i++) {
          const row = sheet.locator('.frow .chip:visible[aria-pressed="false"], .decopt:visible:not(:has-text("chosen"))').nth(i);
          if (await row.count() === 0) break;
          const before = await read();
          await row.click({ timeout: 4000 }).catch(() => {});
          // POLL FOR THE CHANGE, don't sleep and hope. The old
          // `waitForTimeout(700)` paid 700ms on every row whether the sheet had
          // recomposed in 80ms or not — and this file runs its sweep six times
          // per state. It is also the exact idiom the config header names as the
          // suite's real flake source: a fixed sleep is a bet that the machine is
          // no slower than the day the number was picked.
          //
          // Polling is both faster AND a stronger assertion: it waits for the
          // thing the test is about instead of for the clock. The explicit expect
          // below still runs, so a genuinely dead row fails with its own message
          // rather than a poll timeout.
          let after = before;
          await expect.poll(async () => { after = await read(); return after !== before; },
            { timeout: 4000, intervals: [80, 120, 200, 300, 500] }).toBe(true).catch(() => {});
          expect(after !== before, `decisions row #${i + 1} changed nothing (dead row)`).toBe(true);
          swept++;
          await page.locator('.toast.on').waitFor({ state: 'hidden', timeout: 6000 }).catch(() => {});
        }
        if (swept === 0) test.skip(true, 'no unsettled decision rows on this state');
      });

      test('checklist CTA — a task action lands a real destination, never a dead tap', async ({ page }) => {
        test.setTimeout(60_000);
        behaviourOnly(test.info());
        await boot(page, state);
        await openSectionByName(page, 'Your checklist', { timeout: 5000 });
        // A state with no checklist yet: the page's own next-step CTA drafts it,
        // and its rows are what this test is about (12/4/2026; this skipped
        // "no task CTA" on the repast, which had simply never been drafted).
        if (state.noChecklist) {
          await page.locator('[data-parts-kit]').getByRole('button', { name: /^Draft my checklist/ }).click({ timeout: 5000 });
          await settled(page);
        }
        // The checklist is a part page; each step's own action is on ⋯ "Every
        // step on one page". No-op on ?parts=old.
        await openPartMore(page, 'checklist', 'Every step on one page', { timeout: 5000 });
        await expect(page.locator('#sheet-title')).toHaveText('Your checklist', { timeout: 5000 });
        // First task-row action CTA (checklistActionFor renders it) — tapping it
        // must move the host somewhere real: the sheet title changes to the
        // destination sheet (the RIGHT-sheet claim the unit gate can't make), or
        // an in-sheet editor opens. Same-title + same-content = the audit's
        // fall-through dead-end class.
        const sheet = page.locator('.sheet').last();
        const cta = sheet.locator('.mini.rowlink:visible').first();
        await expect(cta, 'a drafted checklist has a task action to tap').toBeVisible({ timeout: 5000 });
        const focusSig = () => page.evaluate(() => {
          const f = document.querySelector('.rowfocus');
          return f ? (f.innerText || '').slice(0, 60) : '';
        });
        const beforeTitle = await page.locator('#sheet-title').innerText();
        const beforeBody = await sheet.innerText({ timeout: 1000 }).catch(() => '');
        const beforeFocus = await focusSig();
        await cta.click({ timeout: 4000 });
        await page.waitForTimeout(1200);
        // A route may legitimately CLOSE the sheet for a stage landing (the
        // day-of run of show) — sheet-gone is arrival, not a dead tap. All
        // reads bounded: a vanished element must answer in a beat, never the
        // 30s locator default (that wait was itself a probe timeout).
        const sheetGone = await page.evaluate(() => !document.querySelector('.sheet'));
        const afterTitle = await page.locator('#sheet-title').innerText({ timeout: 1500 }).catch(() => '');
        const afterBody = await page.locator('.sheet').last().innerText({ timeout: 1500 }).catch(() => '');
        const afterFocus = await focusSig();
        expect(sheetGone || afterTitle !== beforeTitle || afterBody !== beforeBody || afterFocus !== beforeFocus,
          'task CTA changed nothing — dead tap (fall-through class)').toBe(true);
      });

      test('fold peek — the pull handle is in the first viewport', async ({ page }) => {
        // The pull handle is the old shell's fold (#417 flip). The new shell has no
        // fold; its equivalent is theShellHasFourTabs (Next step / Your plan).
        // (Rechecked 12/4/2026: the new shell keeps an .efold node, but it never
        // renders visible on any project; the tabs are its fold.)
        await boot(page, state, '?elegant=1&shell=old');
        const grab = page.locator('.efold-grab');
        // ── THE FOLD MODEL IS A PHONE MODEL (host ruling 2026-08-07) ────────
        // "progress yes, fold no." A pull handle means "there is more below the
        // bottom edge", and a desktop canvas has no bottom edge in that sense:
        // `.escreen` is content-sized there, so the handle marked the foot of a
        // 324px block a third of the way down a 900px canvas.
        //
        // So this test now asserts the contract in BOTH directions rather than
        // skipping half of it — which matters, because two earlier versions of
        // this guard each silently disabled themselves. `count()` passes for a
        // display:none node, and a later `.app.has-more` guard would skip
        // everywhere the moment that class stopped existing.
        const isDesktopCanvas = await page
          .locator('.stagewrap--responsive-command[data-bp="desktop"]').count() > 0;
        // ── THE DAY ITSELF HAS NO FOLD (12/4/2026; this skipped "no fold on this
        // state" on five projects). The handle renders for an ask, or a calm
        // board with days still to go (HostShellV2 .efold); on the day the board
        // is the run of show, with nothing "below" to pull up. Decided by the
        // state's data, not by reading the page, and asserted, not skipped.
        if (state.stateKey === 'day-of') {
          const visibleGrabs = await grab.evaluateAll(
            (els) => els.filter((el) => el.getBoundingClientRect().height > 0).length);
          expect(visibleGrabs, 'the day itself has no fold, so it must show no fold handle').toBe(0);
          return;
        }
        if (isDesktopCanvas) {
          // The handle must be ABSENT here. Asserting the absence is what stops
          // it creeping back — it has done so twice already, once by escaping a
          // height-gated media query and once by auto-placing into a grid.
          const visibleGrabs = await grab.evaluateAll(
            (els) => els.filter((el) => el.getBoundingClientRect().height > 0).length);
          expect(visibleGrabs, 'a desktop canvas has no fold, so it must show no fold handle').toBe(0);
          return;
        }
        // Phone / tablet / tablet-land: the fold model applies and the peek
        // guarantee holds — the handle must exist and sit in the first viewport.
        await expect(grab.first(), 'the fold model applies here, so the handle must render').toBeVisible({ timeout: 5000 });
        // ── TWO CLAIMS, SPLIT AT THE RESERVATION (owner, 11/21/2026: "Fix the
        // test only") ─────────────────────────────────────────────────────
        // `.escreen.on` reserves the foot of the screen for the handle with
        // `min-height: 100dvh - 72px`. While the ask sits at that height, the
        // handle lands about 41px above the bottom: it MUST be in the first
        // viewport. Once the content outgrows the reservation the escreen is
        // content-sized and the handle follows the content by design.
        //
        // The old boundary compared the escreen's HEIGHT to the viewport. The
        // handle's top is escreen top (16-17px) + height + the fold's own
        // inset (14px), so a ~30px band neither skipped nor passed: Repast
        // T-3 at 1024x708 had an escreen 708 tall and the handle 31.4px below
        // the screen, with nothing overlapped or clipped (batch 4b found it at
        // 1024x768 as 774 > 768). Measured at 430, 768 and 1024 wide.
        //
        // Content-sized, the claim is that the handle FOLLOWS the content: its
        // gap below the escreen is the fold's own margin + top padding and
        // nothing more, so no void opens between the ask and the handle.
        // ── A TALL IPAD ENDS ITS FIRST SCREEN WITH THE HANDLE (owner, 11/22/2026) ──
        // The handle is the LAST item inside `.escreen` there, above the docked
        // bar. The same two claims, from inside: at the reserved height the
        // handle sits above the bar; content-sized, it is still the escreen's
        // last thing, with nothing after it but the escreen's own padding.
        // The tall board (both portrait iPads) and the phone's pill (owner
        // ruling 7, 11/23/2026) put the handle inside the first screen; the 13"
        // has no bar since ruling 8, so the screen's foot stands in for it.
        if (await page.locator('.stagewrap[data-tall="1"], .stagewrap[data-pill="1"]').count()) {
          const t = await page.evaluate(() => {
            const esc = document.querySelector('.escreen.on');
            const fold = esc && esc.querySelector('.efold');
            const e = esc.getBoundingClientRect(); const f = fold ? fold.getBoundingClientRect() : null;
            return { escH: e.height, escBottom: e.bottom, minH: parseFloat(getComputedStyle(esc).minHeight),
              pad: parseFloat(getComputedStyle(esc).paddingBottom), foldBottom: f ? f.bottom : null,
              barTop: document.querySelector('[data-tt-bar]') ? document.querySelector('[data-tt-bar]').getBoundingClientRect().top : innerHeight };
          });
          expect(t.foldBottom, 'the handle is inside the first screen').not.toBeNull();
          if (t.escH <= t.minH + 1) expect(t.foldBottom, `reserved height (${Math.round(t.escH)}px): the handle is above the bar`).toBeLessThanOrEqual(t.barTop);
          const tail = t.escBottom - t.foldBottom;
          expect(tail, 'nothing on the first screen after the handle').toBeGreaterThanOrEqual(0);
          expect(tail, 'nothing on the first screen after the handle').toBeLessThanOrEqual(t.pad + 1);
          return;
        }
        const g = await page.evaluate(() => {
          const esc = document.querySelector('.escreen');
          const fold = document.querySelector('.efold');
          const grabEl = document.querySelector('.efold-grab');
          const e = esc.getBoundingClientRect(); const fcs = getComputedStyle(fold);
          return {
            vh: innerHeight, escH: e.height, escBottom: e.bottom,
            minH: parseFloat(getComputedStyle(esc).minHeight),   // NaN for `auto` (short screens)
            inset: parseFloat(fcs.marginTop) + parseFloat(fcs.paddingTop),
            grabTop: grabEl.getBoundingClientRect().top,
          };
        });
        if (g.escH <= g.minH + 1) {
          expect(g.grabTop, `ask at its reserved height (${Math.round(g.escH)}px): the handle is in the first viewport`).toBeLessThan(g.vh);
        } else {
          const gap = g.grabTop - g.escBottom;
          expect(gap, `content-sized ask (${Math.round(g.escH)}px): the handle follows it directly`).toBeGreaterThanOrEqual(0);
          expect(gap, `content-sized ask (${Math.round(g.escH)}px): no space beyond the fold's own ${g.inset}px inset`).toBeLessThanOrEqual(g.inset + 1);
        }
      });
    }
  });
}
