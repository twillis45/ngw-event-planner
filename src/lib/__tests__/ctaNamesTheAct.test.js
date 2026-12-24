// ─── CTAs NAME THE ACT (host ruling 2026-07-28) ──────────────────────────────
//
// "app is not supposed to have do this CTAs" … "they should be the action
// needed." A button that says "Do this first" / "Handle this" / "Take me to it"
// describes the HOST moving, not the work — and at the tiers where those labels
// lived, the layer emitting them has no idea what the act even is. UX_05's rule
// is the same one: buttons carry verbs about the work, not nouns and not trips.
//
// This gate sweeps every CTA-producing surface so the class cannot regrow: the
// persona VOICE table, the playbook engine's authored CTAs, and the checklist
// route labels. Where a tier genuinely can't know the act, the fix is to OMIT
// the override so the engine's concrete label passes through — never to
// substitute a generic one.
const { VOICE } = require('../nextActionRenderer');
const { checklistRouteFor } = require('../taskRoute');
const { ALL_PLAYBOOKS, playbookChecklist } = require('../playbooks');

// Labels that describe travel or vagueness instead of the work.
const BANNED = [
  /^do (this|it)\b/i,
  /^handle (this|it)\b/i,
  // ── THE SAME FAMILY, FOUND BY THE REVIEW BOARD 2026-08-07 ────────────────
  // "Sort it out" shipped live on the blocker cards (HostShellV2.jsx:8450) and
  // this gate did NOT catch it. Worth being precise about why, because the
  // instrument was fine: the JSX-button-text scan below already reads
  // HostShellV2.jsx, so the selector was right and the LIST was short. A gate
  // closes a class only if it enumerates the whole class.
  // These are the remaining ways to tell a host to go and be vague about it.
  /^sort it\b/i,
  /^fix (this|it)\b/i,
  /^deal with (this|it)\b/i,
  /^take care of (this|it)\b/i,
  /^sort (this|that) out\b/i,
  // "take me to it" AND "take me there" — the second slipped past a /^take me to/
  // pattern and shipped live on Ask No Guesswork — then called Ask the Boss (found by clicking, 2026-07-28).
  /^take me\b/i,
  /^go\b/i,
  /^continue$/i,
  /^click here/i,
  /^tap here/i,
  /^learn more$/i,
  /^see (it|more)$/i,
  /^open$/i,          // bare "Open" names no object
  /^view$/i,
];
const isBanned = (label) => BANNED.some((re) => re.test(String(label || '').trim()));
// Same rules, NO trim — for source literals, where a trailing space is the
// signal that the string is a concatenation fragment ('Open ' + vendName) and
// not the whole label. Trimming it first would fail the bare-verb rule against
// a button that actually reads "Open Fired Up BBQ".
const isBannedRaw = (label) => BANNED.some((re) => re.test(String(label || '')));

describe('no CTA describes a trip instead of the work', () => {
  test('every persona VOICE primaryCta names an act', () => {
    const bad = [];
    for (const [category, personas] of Object.entries(VOICE || {})) {
      for (const [persona, entry] of Object.entries(personas || {})) {
        const out = typeof entry === 'function' ? entry({ moreCount: 2, title: 'x', settleCount: 1 }) : entry;
        const cta = out && out.primaryCta;
        if (cta && isBanned(cta)) bad.push(`${category}.${persona} → "${cta}"`);
      }
    }
    expect(bad).toEqual([]);
  });

  test('every checklist route label names an act', () => {
    const iso = (n) => { const d = new Date(); d.setDate(d.getDate() + n); d.setHours(12); return d.toISOString().slice(0, 10); };
    const bad = new Set();
    for (const pb of ALL_PLAYBOOKS) {
      const type = pb.label || pb.type || pb.id;
      const ev = { id: 'cta', type, date: iso(45), guests: 24, venueCity: 'McHenry', venueState: 'MD' };
      let rows = [];
      try { rows = playbookChecklist(ev) || []; } catch { rows = []; }
      for (const t of rows) {
        const task = typeof t === 'string' ? t : t.task;
        let hit = null;
        try { hit = checklistRouteFor(task, { week: t.week, category: t.category }, ev); } catch { /* covered elsewhere */ }
        if (hit && isBanned(hit.label)) bad.add(`${type} :: "${hit.label}"`);
      }
    }
    expect([...bad]).toEqual([]);
  });

  // ── THE PRODUCER SWEEP (added 2026-07-28 after the class regrew) ───────────
  //
  // The two tests above walk the VOICE table and the checklist router — and the
  // host still found "Do this" on the live hero the same day. It came from the
  // CommandCenter tier ladder, a THIRD producer neither test touched. Same
  // lesson the policy-fork gate taught: a gate closes a class only if it spans
  // every tree and idiom that can emit one.
  //
  // Running the whole ladder would need a fixture per tier and would still only
  // cover the branches that happen to fire. A literal scan covers every branch
  // unconditionally, including ones no fixture reaches.
  const fs = require('fs');
  const path = require('path');
  const ROOT = path.resolve(__dirname, '../../..');
  const CTA_FILES = [
    'src/CommandCenter.jsx',
    'src/lib/phaseProgress.js',
    'src/lib/nextActionRenderer.js',
    'src/lib/taskRoute.js',
    'hostv2/src/HostShellV2.jsx',
  ].filter((f) => fs.existsSync(path.join(ROOT, f)));

  // Comments explain the rule and quote the banned labels — scanning them would
  // fail the gate on its own documentation.
  const stripComments = (s) => s
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .split('\n').map((l) => l.replace(/(^|[^:'"])\/\/.*$/, '$1')).join('\n');

  const CTA_KEY = /(?:primaryCta|secondaryCta|actionLabel|ctaLabel|cta)\s*:\s*'([^']*)'/g;

  test('every CTA literal in every producer names an act', () => {
    const bad = [];
    for (const f of CTA_FILES) {
      const src = stripComments(fs.readFileSync(path.join(ROOT, f), 'utf8'));
      let m;
      while ((m = CTA_KEY.exec(src))) {
        const label = m[1].trim();
        // 'Go' is the ONE sanctioned sentinel: the shell rewrites it into
        // "Open <real destination>" so the button still names where it lands.
        // Proven still live by the test below — if that translation is ever
        // deleted, this exemption fails with it rather than rotting open.
        if (label === 'Go') continue;
        if (isBanned(label)) bad.push(`${f} → "${label}"`);
      }
    }
    expect(bad).toEqual([]);
  });

  test("the 'Go' sentinel exemption is still earned — the shell translates it", () => {
    const shell = fs.readFileSync(path.join(ROOT, 'hostv2/src/HostShellV2.jsx'), 'utf8');
    // ONE helper does the translation for every render site. If it is deleted or
    // stops handling the sentinel, the exemption above dies with it.
    expect(shell).toMatch(/function ctaLabelFor\(/);
    expect(shell).toMatch(/if \(given && given !== 'Go'\) return given;/);
    expect(shell).toMatch(/return 'Open ' \+ where;/);
  });

  // The scan above reads OBJECT KEYS (`cta: '…'`). The host's live report was a
  // button whose label was JSX TEXT — `<button className="cta">Take me to it
  // </button>` — which no key-based regex can see. Four of those were sitting in
  // the shell, untouched by every engine-side cleanup. Both idioms, or neither.
  // "Do it for me" is the PRODUCT NAME of the DIFM feature (lib/doItForMe.js) —
  // the app writing the thing for you. It reads as `^do it` but it is the exact
  // opposite of a vague trip label: it names precisely what the button does.
  const ALLOWED_FEATURE_NAMES = new Set(['Do it for me']);

  test('no banned label is hard-typed as JSX button text', () => {
    const bad = [];
    for (const f of ['hostv2/src/HostShellV2.jsx', 'hostv2/src/InviteV2.jsx']) {
      const full = path.join(ROOT, f);
      if (!fs.existsSync(full)) continue;
      // A JSX comment `{/* … */}` in front of a label left an empty `{}` that
      // stopped the text match (#131 red-proof, 11/16/2026): drop it.
      const src = stripComments(fs.readFileSync(full, 'utf8')).replace(/\{\s*\}/g, '');
      // Literal text between a <button …> and its </button>, plus the ternary
      // string literals inside a button's children.
      // `(?:=>|[^>])` — the arrow alternative must come FIRST, or the lazy
      // quantifier stops at the `>` of an onClick arrow function and the "tag"
      // ends mid-attribute.
      // ── THE WINDOW WAS COUNTING INDENTATION (found 2026-08-07) ────────────
      // This was `{2,60}`, and that is why "Sort it out" shipped live on the
      // blocker cards and this gate stayed green over it. The label is ELEVEN
      // characters. The captured run is not:
      //
      //   >\n                            Sort it out\n                          <
      //
      // 67 characters, because a button nested six levels deep in JSX carries
      // its indentation between the tags. The cap was measuring whitespace, so
      // every deeply-nested button in the file was structurally invisible —
      // which is most of them. Widened to 400 to clear any real indent, with
      // the LENGTH CHECK MOVED AFTER trim() where it was always meant to be:
      // the 60 is a bound on the label, not on the source text around it.
      const BTN = /<button\b(?:=>|[^>])*?>([^<{]{2,400})</g;
      let m;
      while ((m = BTN.exec(src))) {
        const label = m[1].trim();
        if (label.length > 60) continue;   // prose, not a button label
        if (label && isBanned(label) && !ALLOWED_FEATURE_NAMES.has(label)) bad.push(`${f} → "${label}"`);
      }
      // Ternary/expression labels — isBannedRaw, see above.
      const INLINE = /<button\b(?:=>|[^>])*?>\{[^}]*?'([^']{2,60})'/g;
      while ((m = INLINE.exec(src))) {
        const label = m[1];
        if (label.trim() !== 'Go' && isBannedRaw(label) && !ALLOWED_FEATURE_NAMES.has(label.trim())) bad.push(`${f} → "${label.trim()}"`);
      }
    }
    expect(bad).toEqual([]);
  });

  // ── A SPAN WITH role="button" IS A BUTTON (#131, owner's live demo 11/15) ──
  // "Take me there →" shipped on the vendor card's "Next:" line as a
  // <span role="button">, so the <button>-only scan above never read it — the
  // same label the 7/28 click-through audit had already removed elsewhere.
  // Anything a host can tap is held to the same list.
  test('no banned label is hard-typed on a role="button" element', () => {
    const bad = [];
    for (const f of ['hostv2/src/HostShellV2.jsx', 'hostv2/src/InviteV2.jsx']) {
      const full = path.join(ROOT, f);
      if (!fs.existsSync(full)) continue;
      // A JSX comment `{/* … */}` in front of a label left an empty `{}` that
      // stopped the text match (#131 red-proof, 11/16/2026): drop it.
      const src = stripComments(fs.readFileSync(full, 'utf8')).replace(/\{\s*\}/g, '');
      const ROLE_TEXT = /<[a-z][\w.]*\b(?=(?:=>|[^>])*?\brole="button")(?:=>|[^>])*?>([^<{]{2,400})</g;
      let m;
      while ((m = ROLE_TEXT.exec(src))) {
        const label = m[1].replace(/→/g, '').trim();
        if (!label || label.length > 60) continue;
        if (isBanned(label) && !ALLOWED_FEATURE_NAMES.has(label)) bad.push(`${f} → "${label}"`);
      }
      const ROLE_INLINE = /<[a-z][\w.]*\b(?=(?:=>|[^>])*?\brole="button")(?:=>|[^>])*?>\s*\{[^}]*?'([^']{2,60})'/g;
      while ((m = ROLE_INLINE.exec(src))) {
        const label = m[1];
        if (label.trim() !== 'Go' && isBannedRaw(label) && !ALLOWED_FEATURE_NAMES.has(label.trim())) bad.push(`${f} → "${label.trim()}"`);
      }
    }
    expect(bad).toEqual([]);
  });

  test('every phase cue names its work from its own label as an act', () => {
    const { cueActionLabel } = require('../phaseProgress');
    // the label is the cue's own words, whatever the axis (cueActionCoverage scans the axes)
    const label = cueActionLabel({ id: 'location', label: 'Add the location.' });
    expect(isBanned(label)).toBe(false);
    expect(label.length).toBeGreaterThan(4);   // not a bare verb
  });

  test('the banned list actually bites (guard against a dead gate)', () => {
    expect(isBanned('Do this first')).toBe(true);
    expect(isBanned('Handle this')).toBe(true);
    expect(isBanned('Take me to it')).toBe(true);
    expect(isBanned('Take me there')).toBe(true);   // the variant that shipped
    expect(isBanned('Open')).toBe(true);
    // …and real labels pass
    expect(isBanned('Open the list')).toBe(false);
    expect(isBanned('Make the call')).toBe(false);
    expect(isBanned('Set the start time')).toBe(false);
    expect(isBanned('Build the day')).toBe(false);
  });
});

// ─── THE LABEL AND THE ROUTE MUST COME FROM ONE RESOLUTION ───────────────────
//
// Host, 2026-07-28: "this CTA destination is not correct." The hero read
// "Open travel & stays" and landed on the plan list. Cause: the compression
// tier took the LABEL from the checklist router but kept the task deep-link as
// its ROUTE — I had even written a comment calling the task row "tighter".
//
// A label naming one destination while the route goes to another is a lying CTA
// wearing an honest name, which is worse than the generic label it replaced:
// "Do this" at least promised nothing.
describe('a hero CTA goes where its label says', () => {
  const fs = require('fs');
  const path = require('path');
  const cc = fs.readFileSync(path.resolve(__dirname, '../..', 'CommandCenter.jsx'), 'utf8');

  test('label and route both read the same resolution', () => {
    expect(cc).toMatch(/const routerHit = _lead \? _lead\.hit : null;/);
    expect(cc).toMatch(/primaryCta: routerHit\.label,/);
    expect(cc).toMatch(/primaryRoute: routerHit\.route,/);
  });

  // ── THE HERO NEVER LANDS ON A LIST (host ruling 2026-07-28) ────────────────
  // "dont have the hero CTAs go to the checklist. They should have final
  // destination. not 2 click to get to the deal."
  test('a row the router cannot PLACE never becomes the hero', () => {
    // The tier leads with the first do-now row that resolves to a real
    // destination, and explicitly refuses routes back onto the task list.
    expect(cc).toMatch(/hit\.route\.tab === 'Planning Tasks' \|\| hit\.route\.tab === 'Timeline'/);
    expect(cc).toMatch(/if \(!routerHit\) return null;/);
  });

  test('no checklist fallback label survives in this tier', () => {
    const tier = cc.slice(cc.indexOf('THE HERO NEVER LANDS ON THE CHECKLIST'));
    const block = tier.slice(0, tier.indexOf('// Tier 5'));
    expect(block).not.toMatch(/'Open your checklist'/);
  });

  test('the label is never taken from the router while the route ignores it', () => {
    // The exact shape of the defect: hit.label used with firstRoute alongside.
    expect(cc).not.toMatch(/hit && hit\.label\)[\s\S]{0,400}primaryRoute: firstRoute,/);
  });
});

// ─── "THEN, IN ORDER" — NO ARROW WITHOUT A DESTINATION ───────────────────────
//
// Host ask 2026-07-28: "audit Then in Order for dead links."
//
// Result of the sweep — 39 playbooks × T-45/14/3, every row's route through
// resolveRoute: ZERO dead links. Nothing in that list currently fails to open.
//
// But the arrow was rendered UNCONDITIONALLY, so the promise was structural
// rather than earned: the first row to arrive without a resolvable route would
// have shown a → and then toasted "Not wired here yet". This gate keeps the
// glyph tied to the navigation, so the class cannot appear at all.
describe('the then-in-order rows only promise what they deliver', () => {
  const fs = require('fs');
  const path = require('path');
  const shell = fs.readFileSync(
    path.resolve(__dirname, '../../..', 'hostv2/src/HostShellV2.jsx'), 'utf8');

  test('the row arrow is conditional, not hard-coded', () => {
    // bf6f66a8f (12/11): the typed → became <Glyph name="chevron">; the arrow stays conditional on `goes`.
    expect(shell).toMatch(/\{goes && <Glyph name="chevron" size=\{12\} className="ef-g" \/>\}/);
    // …and none of the row's arrows (typed or Glyph) is hard-coded at the end of a row button.
    expect(shell).not.toMatch(/<span className="ef-g" aria-hidden="true">→<\/span><\/span>\s*\n\s*<\/button>/);
    expect(shell).not.toMatch(/(?<!&& )<Glyph name="chevron" size=\{12\} className="ef-g" \/><\/span>\s*\n\s*<\/button>/);
  });

  test('settling in place is opt-in, and only where a slot exists', () => {
    // ── THE DEAD-ROW CLASS (host click-through, 2026-07-28) ──────────────────
    // onCta's settle branch does `setEditor(key); spotlight(key)`, and the
    // editor slot mounts at ONE site — inside the ask-card loop, via
    // `editor === key`. Any caller passing a key with no slot got SILENCE:
    // rain, food, shopping and seats all dimmed and did nothing, and a sweep
    // of their routes never saw it because the routes were fine.
    // The fix is structural: settling requires an explicit canSettle, so a new
    // call site is safe (routes) by default instead of silently dead.
    expect(shell).toMatch(/const onCta = \(a, key, opts\) =>/);
    expect(shell).toMatch(/if \(kind && opts && opts\.canSettle\) \{/);

    // One slot, and only the callers whose key that slot actually listens for.
    // TWO qualify: the in-card CTA, and the Plan tile (which passes the hero
    // CARD's key, so `editor === key` mounts it). Everything else routes.
    expect((shell.match(/className="editor-slot"/g) || []).length).toBe(1);
    // Take the rest of the LINE after each `onCta(` — a `)` matcher stops early
    // on nested calls like String(queue[0].id || 0) and silently undercounts.
    const calls = shell.split('onCta(').slice(1).map((s) => s.split('\n')[0]);
    expect(calls.length).toBeGreaterThanOrEqual(4);
    const settlers = calls.filter((c) => /canSettle/.test(c));
    expect(settlers.length).toBe(2);
    // A new call site defaults to routing — it cannot be silently dead.
    expect(calls.filter((c) => !/canSettle/.test(c)).length).toBeGreaterThanOrEqual(2);
  });

  test('every route the then-list can emit still resolves', () => {
    // The sweep, kept as a live gate rather than a one-off finding.
    const { eventPlan } = require('../../CommandCenter');
    const { resolveRoute } = require('../routeResolver');
    const { ALL_PLAYBOOKS } = require('../playbooks');
    const iso = (n) => { const d = new Date(); d.setDate(d.getDate() + n); d.setHours(12); return d.toISOString().slice(0, 10); };
    const dead = [];
    for (const pb of ALL_PLAYBOOKS) {
      const type = pb.label || pb.type || pb.id;
      for (const days of [45, 14, 3]) {
        let plan = null;
        try {
          plan = eventPlan({ id: 'dl', type, date: iso(days), guestCount: 24,
            venueCity: 'McHenry', venueState: 'MD', totalBudget: 5000 });
        } catch (_e) { continue; }
        for (const a of ((plan && plan.queue) || []).slice(1).filter((x) => x && x.level !== 'critical')) {
          if (a.kind === 'bundle') continue;            // bundles open their own sheet
          let r = null;
          try { r = resolveRoute(a.route); } catch (_e) { r = null; }
          // A row with no route at all is allowed — it simply wears no arrow now.
          if (a.route && !r) dead.push(`${type} @T-${days} :: ${String(a.title || '').slice(0, 50)}`);
        }
      }
    }
    expect(dead).toEqual([]);
  });
});

// ─── THE "in the full app" CHIP MUST BE DERIVED, NOT MIRRORED ────────────────
// The hero's `lands` check was a hand-kept TAB LIST and it drifted twice: Travel
// (fixed 2026-07-28) and then "Assign it" → tab:'Event Details' + focusField:
// 'space', which resolveRoute has always landed on the space sheet. The host saw
// a CTA naming a real act that refused to move. A mirror of the resolver can
// always fall behind it — the exact bug-factory lib/routeResolver was built to
// kill — so `lands` now ASKS the resolver.
describe('the unwired chip tells the truth', () => {
  const fs = require('fs');
  const path = require('path');
  const shell = fs.readFileSync(
    path.resolve(__dirname, '../../..', 'hostv2/src/HostShellV2.jsx'), 'utf8');

  test('lands is derived from resolveRoute, not a tab allowlist', () => {
    expect(shell).toMatch(/const lands = wired \|\| \(\(\) => \{[\s\S]{0,240}?resolveRoute\(a\.route\)/);
    // The old mirror must be gone — if it comes back it will drift again.
    expect(shell).not.toMatch(/const lands = wired \|\| \(a\.route && \[/);
  });

  test("the routes that shipped dead now resolve", () => {
    const { resolveRoute } = require('../routeResolver');
    // "Assign it" (taskRoute) — the one the host reported.
    expect(resolveRoute({ tab: 'Event Details', focusField: 'space' })).toBeTruthy();
    // Travel — the previous drift, kept as a regression guard.
    expect(resolveRoute({ tab: 'Travel' })).toBeTruthy();
    // Communication lands on the Messages sheet since 11/20/2026 (it was
    // deliberately unroutable while hostv2 had no such surface)…
    expect(resolveRoute({ tab: 'Communication' })).toEqual({ kind: 'messages', focus: null });
    // …but never a "Reply to <one message>": the sheet is read-only.
    expect(resolveRoute({ tab: 'Communication', commId: 'c1' })).toBeNull();
    // …and a tab the resolver does not know still is, so the chip stays honest.
    expect(resolveRoute({ tab: 'Documents' })).toBeNull();
  });
});

// ── NO REPLY OR NUDGE LANDS ON A READ-ONLY VIEW (coordinator, 11/20/2026) ─────
// The Messages sheet shows what went out and cannot reply, nudge or compose.
// Two hostv2 paths reach 'Communication': the engine's inbound-message action
// ("Reply to …", primaryCta 'Reply') and the day-of approvals alert ("Nudge
// them so the day-of plan can lock."). Both must keep their truthful toast.
describe('a Reply or Nudge never lands on the read-only Messages sheet', () => {
  // The day-of alert router moved to DayPage.jsx with The Day (Wave 3, 12/1/2026); read both.
  const shell = ['HostShellV2.jsx', 'DayPage.jsx'].map((f) => require('fs').readFileSync(require('path').join(__dirname, '..', '..', '..', 'hostv2/src', f), 'utf8')).join('\n');
  test("the engine's inbound-message action does not resolve to a landing", () => {
    const { resolveRoute } = require('../routeResolver');
    const { eventPlan } = require('../../CommandCenter');
    const d = new Date(); d.setDate(d.getDate() + 20);
    const ev = { id: 'p', name: 'P', type: 'Gathering', date: d.toISOString().slice(0, 10), startTime: '18:00', startTimeSource: 'host',
      venue: 'Vida’s place', guestEstimate: 8, guestCountSource: 'host', totalBudget: 800, guests: [], vendors: [], budget: [], timeline: [],
      commClient: [{ id: 'c1', direction: 'inbound', channel: 'vendor', senderName: 'Rosa', body: 'Can we move to 3pm?', createdAt: new Date().toISOString() }] };
    const reply = (eventPlan(ev).nextActions || []).find((a) => a.route && a.route.tab === 'Communication');
    // Premise: the action really is in the queue, as a Reply.
    expect(reply).toBeTruthy();
    expect(reply.cta).toBe('Reply');
    expect(resolveRoute(reply.route)).toBeNull();
  });

  test('the day-of approvals alert keeps its toast and opens no sheet', () => {
    const branch = /if \(\/communication\/i\.test\(to\)\) \{([^}]*)\}/.exec(shell);
    expect(branch).toBeTruthy();
    expect(branch[1]).toMatch(/toast\(/);
    expect(branch[1]).not.toMatch(/setSheet|routeSheet|kind: 'messages'/);
  });
});
