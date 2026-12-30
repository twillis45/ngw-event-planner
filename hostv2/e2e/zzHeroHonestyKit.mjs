// Shared by zzHeroHonesty*.spec.mjs (the hero-honesty audit, 12/14/2026). Not a spec.
// Every expected value is computed HERE from the seeded plan and the pinned clock, never read from the page.
import fs from 'node:fs';
import { expect, settled, scratchDir, litKeyInPage, openShellMenu } from './fixtures.mjs';
import { newPage } from './focusLandingKit.mjs';
import { loadRootLib } from './rootLibKit.mjs';
import { TRIP_SEEDS } from './tripWorkflowsSeeds.mjs';

export const SHOTS = new URL('../review-artifacts/hero-honesty-audit/', import.meta.url).pathname;
export const RES = SHOTS + 'results/';
fs.mkdirSync(RES, { recursive: true });
export const CACHE = process.env.HHA_CACHE || scratchDir('hero-honesty-cache') + '/';

export const VP = {
  D: { name: '1440x900', w: 1440, h: 900, touch: false },
  IL: { name: '1180x820 touch', w: 1180, h: 820, touch: true },
  IP: { name: '820x1180 touch', w: 820, h: 1180, touch: true },
  P: { name: '390x844 touch', w: 390, h: 844, touch: true, mobile: true },
  PL: { name: '844x390 touch', w: 844, h: 390, touch: true, mobile: true },
};

// ── dates, from the seed and the pinned clock ──
const pad = (n) => String(n).padStart(2, '0');
export const addDays = (iso, n) => { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
export const daysBetween = (fromIso, toIso) => Math.round((new Date(toIso + 'T12:00:00') - new Date(fromIso + 'T12:00:00')) / 864e5);
export const shortDate = (iso) => new Date(iso + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
export const longDate = (iso) => new Date(iso + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
export const usd = (n) => '$' + Math.round(n).toLocaleString('en-US');

// ── the plans: cookout (hand seed, the calm-top spec's own) and the six types created the way a host creates them ──
const g = (n, rsvp) => ({ id: 'g' + n, name: 'Guest Number' + n, rsvp, email: 'g' + n + '@example.com' });
export const COOKOUT = (over = {}) => ({ id: 'hha-cookout', name: 'Todd’s Winter Cookout', type: 'Cookout', createdAt: '2026-10-01', date: '2026-12-18', startTime: '15:00', startTimeSource: 'host',
  venue: 'Elm Court Hall', venueAddress: '42 Elm Ct, Springfield, VA 22150', guestMode: 'list', guestEstimate: 12, guestCountSource: 'host',
  guests: Array.from({ length: 12 }, (_, i) => g(i, i < 7 ? 'Yes' : 'Pending')), vendors: [], budget: [], timeline: [], ...over });
// every cookout question answered, nothing to seat: the board has nothing due and goes calm (theCalmTopInTheDepthLook.spec.mjs)
export const COOKOUT_CALM = (over = {}) => COOKOUT({ totalBudget: 1200, guestEstimate: 8, guests: [1, 2, 3, 4, 5, 6, 7, 8].map((n) => g(n, 'Maybe')), date: '2027-01-18',
  dietaryNoted: true, allergiesNoted: true, rainPlan: 'Move it indoors', must_have_moment: 'The toast', venueConfirmed: true,
  foodChoices: { grill_master: 'Host grills', cooking_model: 'Host cooks everything', drinks: 'Red drink + soda + water (family-friendly)', music: 'Curated playlist + good speaker', game_day: 'No — cookout only', shade_seating: 'Existing patio/yard shade' }, ...over });
// SEEDS: a plan type the app's own sentence box cannot file. HOST_TYPES (src/lib/smartParseEvent.js) leaves out "the business types a host never
// plans" (board meeting, conference, team retreat), so no sentence yields a Team Retreat: the parser returns type null or Day Party (measured
// 12/23/2026), and ensurePlan used to try four sentences until the 120 s limit. The seed is the trip crawl's own Team Retreat (tripWorkflowsSeeds.mjs:
// one seed per travel type, already made-up and multi-day), read by `created` before the cache. Its dates are relative to the real day, which the
// matrix allows: every state shifts the pinned clock from the seed's own date (build() in the spec).
const { default: TEAM_RETREAT } = await loadRootLib('playbooks/data/teamRetreat.js', { bundle: true });
export const SEEDS = Object.freeze({ retreat: () => JSON.parse(JSON.stringify(TRIP_SEEDS[TEAM_RETREAT.type])) });
// RULE GUARD (pure): the seed is filed under the playbook's own type name and spans the days the playbook says a retreat takes
// (typicalDurationHours, whole days); returns what is wrong, [] when nothing is.
export const retreatSeedFaults = () => {
  const ev = SEEDS.retreat(); const need = Math.floor(TEAM_RETREAT.meta.typicalDurationHours / 24); const days = ev.date && ev.endDate ? daysBetween(ev.date, ev.endDate) + 1 : 0;
  return [ev.type === TEAM_RETREAT.type ? null : 'type ' + ev.type, days >= need ? null : days + ' days, the playbook says ' + need].filter(Boolean);
};
export const created = (k) => (SEEDS[k] ? SEEDS[k]() : JSON.parse(fs.readFileSync(CACHE + 'ev-' + k + '.json', 'utf8')));
// A plan typed the way a host types it (the six types the sentence box files; a Team Retreat is a hand seed, see SEEDS).
export const SENTENCES = {
  couples: ['Couples trip to Cancun, Mexico for 2, June 10-14, we are flying'], wedding: ['Wedding for 80 guests on September 18 at a vineyard in Virginia'],
  birthday: ['Birthday party for my daughter turning 8, 15 kids, May 15 at our house'], elopement: ['Elopement for two in Sedona, Arizona on June 6'], group: ['Group trip to Nashville for 8 friends, June 18-21'],
};
export const ensurePlan = async (browser, k) => {
  if (SEEDS[k]) return created(k);
  const f = CACHE + 'ev-' + k + '.json';
  if (fs.existsSync(f)) return created(k);
  const sentence = SENTENCES[k][0];
  const { ctx, page } = await newPage(browser, { w: 1440, h: 900, touch: false });
  let made = null;
  try {
    await page.clock.setFixedTime(new Date(CREATED_CLOCK + 'T10:00:00'));
    await page.goto('./?elegant=1&neu=1');
    await page.getByRole('button', { name: 'Start my event' }).first().click();
    await page.getByPlaceholder(/crab feast/i).first().fill(sentence);
    await page.getByRole('button', { name: /^Put my plan together$/ }).click();
    await expect(page.getByRole('button', { name: /^Open your plan$/ })).toBeVisible({ timeout: 40_000 });
    made = await page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events') || '[]').at(-1));
  } finally { await ctx.close(); }
  made.createdFromSentence = sentence;
  fs.writeFileSync(f, JSON.stringify(made, null, 1));
  return made;
};
export const CREATED_CLOCK = '2027-04-20';   // the clock the plans were typed under

// ── where a plan LANDS, by the kind of day it is (one table; read by every zzHeroHonesty spec) ──
// The stages are the app's own (src/lib/landingStage.js STAGES), so a renamed stage fails here at load instead of silently matching nothing.
// Owner rulings: (b) 11/23/2026, a live day opens on The Day; (c) 11/24/2026, a finished event opens on After; before it, the plan (Next step).
const { STAGES } = await loadRootLib('landingStage.js', { bundle: true });
export const LANDS = Object.freeze({ future: 'plan', nodate: 'plan', today: 'day', past: 'after' });
// each stage's page, by the marker the page draws itself: Next step is the shell's board (HostShellV2), The Day is DayPage's section (the live
// morning and the preview both draw .day-sec), After is [data-after-page] (AfterPage / NeuAfterPage)
export const STAGE_PAGE = Object.freeze({ plan: { name: 'Next step', mark: '.board[data-shell-view="next"]' }, day: { name: 'The Day', mark: '.day-sec[role="main"]' }, after: { name: 'After', mark: '[data-after-page]' } });
for (const st of Object.values(LANDS)) if (!STAGES.includes(st) || !STAGE_PAGE[st]) throw new Error('zzHeroHonestyKit: landing stage ' + st + ' is not one of the app\'s STAGES (' + STAGES + ') with a page marker');
// RULE GUARD (pure): every page marker above is still DRAWN by the app's own JSX: its class(es) and attribute(s) sit on one rendered tag, outside
// comments and strings of querySelector. Matching a bare word passed on a comment and a querySelector (Opus review 12/23/2026), so the marker's own
// parts are read from the selector and looked for as JSX attributes (` name` before = / space / > / slash, or className="... name ...").
const stripComments = (src) => src.replace(/\{\/\*[\s\S]*?\*\/\}/g, '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');
export const markerParts = (mark) => ({ classes: [...mark.matchAll(/\.([\w-]+)/g)].map((m) => m[1]), attrs: [...mark.matchAll(/\[([\w-]+)/g)].map((m) => m[1]) });
export const drawsMarker = (src, mark) => { const { classes, attrs } = markerParts(mark);
  return stripComments(src).split('\n').some((l) => /<[A-Za-z]/.test(l) && classes.every((c) => new RegExp('className=(?:"[^"]*|\\{\'[^\']*)(?<![\\w-])' + c + '(?![\\w-])').test(l)) && attrs.every((a) => new RegExp('\\s' + a + '(?=[\\s=>/}])').test(l))); };
export const readAppJsx = () => { const dir = new URL('../src/', import.meta.url); return fs.readdirSync(dir).filter((f) => /\.jsx$/.test(f)).map((f) => fs.readFileSync(new URL(f, dir), 'utf8')).join('\n'); };
export const markersMissingFromSource = (src = readAppJsx()) => Object.entries(STAGE_PAGE).filter(([, { mark }]) => !drawsMarker(src, mark)).map(([st]) => st);
// the same source with one stage's marker renamed where it is drawn (its first class, else its first attribute): the red-proof of the guard, for each stage
export const withMarkerRenamed = (src, stage) => { const { classes, attrs } = markerParts(STAGE_PAGE[stage].mark);
  return classes.length ? src.replace(new RegExp('(className=(?:"[^"]*|\\{\'[^\']*)(?<![\\w-]))' + classes[0] + '(?![\\w-])', 'g'), '$1' + classes[0] + '-gone') : src.replace(new RegExp('(\\s)' + attrs[0] + '(?=[\\s=>/}])', 'g'), '$1' + attrs[0] + '-gone'); };
// RULE GUARD (pure): LANDS is what the app's own landingStage() answers for each kind of day, called, not retyped
const { landingStage } = await loadRootLib('landingStage.js', { bundle: true });
export const landsDisagree = () => { const now = '2026-12-10'; const ev = { future: { date: addDays(now, 5) }, today: { date: now }, past: { date: addDays(now, -5) }, nodate: {} };
  return Object.keys(LANDS).filter((k) => landingStage({ event: ev[k], ownPlan: true, now: new Date(now + 'T10:00:00') }) !== LANDS[k]); };
export const landedOn = (page, kind) => page.locator(STAGE_PAGE[LANDS[kind]].mark).first().isVisible();

// ── seeding and opening ──
export async function open(browser, { vp, ev, today, look = 'neu', theme = 'dark', skipCalm = false }) {
  const { ctx, page } = await newPage(browser, vp);
  const errors = []; page.on('pageerror', (e) => errors.push(String(e && e.message || e)));
  await page.clock.setFixedTime(new Date(today + 'T10:00:00'));
  await page.addInitScript(([e, th, skip]) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); if (skip) sessionStorage.setItem('ngw-neu-calm-seen', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); localStorage.setItem('ngw-theme', th);
  }, [ev, theme, skipCalm]);
  await page.goto('?elegant=1' + (look === 'neu' ? '&neu=1' : '') + '&theme=' + theme + '&noanalytics=1');
  await settled(page);
  return { ctx, page, errors };
}
export const saved = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events') || '[]')[0]);

export const closeLayers = async (page) => { for (let i = 0; i < 3 && await page.locator('.sheet, [data-parts-kit]:not([data-under]), [data-guests-kit]').count(); i++) { await page.keyboard.press('Escape'); await page.waitForTimeout(350); } };
export const goPlace = async (page, place) => {
  await closeLayers(page);
  await openShellMenu(page);   // owner 12/26/2026: upright, the places are behind the menu button
  const wide = page.locator('[data-shell-place="' + place + '"]');
  const tab = page.locator('[data-shell-tab="' + place + '"]');
  if (await wide.count() && await wide.first().isVisible()) await wide.first().click();
  else if (await tab.count() && await tab.first().isVisible()) await tab.first().click();
  else { await page.getByRole('button', { name: /^(Show places|Menu)$/ }).first().click(); await page.getByRole('button', { name: place === 'plan' ? 'Your plan' : 'Next step', exact: true }).first().click(); }
  await page.waitForTimeout(700);
};
export const closeCalm = async (page) => { const go = page.locator('[data-neu-calm-go]'); if (await go.count()) { await go.first().click(); await page.waitForTimeout(700); } };

// ── what the screen says, read in the page (text and geometry only; no judgment here) ──
export const SNAP = (isLitKey) => {
  const vis = (e) => { if (!e) return false; const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' && !e.closest('[inert]') && +cs.opacity > 0.01; };
  const T = (e) => (e ? e.innerText.replace(/\s+/g, ' ').trim() : null);
  const q = (s, r = document) => r.querySelector(s);
  const all = (s, r = document) => [...r.querySelectorAll(s)].filter(vis);
  const rect = (e) => { if (!e) return null; const r = e.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), top: Math.round(r.top), bottom: Math.round(r.bottom) }; };
  const out = { vw: innerWidth, vh: innerHeight, theme: document.documentElement.getAttribute('data-theme'), sw: document.documentElement.scrollWidth };
  const calm = q('[data-neu-calm]');
  out.calm = calm ? {
    name: T(q('.neu-calm-name', calm)), date: T(q('.neu-calm-date', calm)), ring: (q('.neu-calm-ring', calm) || { getAttribute: () => null }).getAttribute('aria-label'),
    ask: T(q('.neu-calm-ask', calm)), line: T(q('.neu-calm-line', calm)),
    dots: { done: calm.querySelectorAll('.neu-calm-dot.is-done').length, now: calm.querySelectorAll('.neu-calm-dot.is-now').length, open: calm.querySelectorAll('.neu-calm-dot.is-open').length },
    lead: vis(q('.neu-calm-lt', calm)) ? T(q('.neu-calm-lt', calm)) : null, leadSub: vis(q('.neu-calm-lead small', calm)) ? T(q('.neu-calm-lead small', calm)) : null, then: all('.neu-calm-row', calm).map(T), asideShown: vis(q('[data-neu-calm-side]', calm)), keys: all('.neu-calm-go, .neu-calm-lead, .neu-calm-row', calm).length,
    go: T(q('[data-neu-calm-go]', calm)), goRect: rect(q('[data-neu-calm-go]', calm)), text: T(calm),
  } : null;
  const board = q('.board[data-shell-view="next"]');
  const shell = q('[data-shell-view]');
  out.view = shell ? shell.getAttribute('data-shell-view') : null;
  if (board && vis(board)) {
    const hero = q('.hero', board) || board;
    const cm = q('[data-neu-cm]', board);
    const wr = q('[data-wrapped]', board);
    const lit = [...document.querySelectorAll('.board[data-shell-view="next"] :is(button, .cta, .neu-af-cta, [data-wrapped-lit], .cp-look), [data-shell-cta] :is(button, .cta)')].filter(isLitKey);   // isLitKey: fixtures.mjs, the one definition
    const primary = [...new Set(lit)];
    out.next = {
      text: T(board).slice(0, 7000), heroText: T(hero).slice(0, 2500),
      ask: T(q('.escreen .ask', board)), truth: T(q('.escreen .truth', board)), kicker: T(q('[data-dn-kicker]', board)), heroPart: (q('.escreen .ask', board) || { getAttribute: () => null }).getAttribute('data-hero-part'),
      calmHead: T(q('[data-neu-cm-head], .cp-head', board)), calmLine: T(q('.neu-cm-line', board)), calmNames: T(q('.neu-cm-names', board)), calmFine: T(q('.neu-cm-fine', board)),
      calmDots: cm ? { done: cm.querySelectorAll('.neu-cm-dot.is-done').length, open: cm.querySelectorAll('.neu-cm-dot.is-open').length } : null,
      verdict: T(q('.verdict', board)), wrapped: wr ? T(wr) : null, wrappedTitle: wr ? T(q('.neu-wr-title', wr)) : null, wrappedOwed: wr ? T(q('[data-wrapped-owed]', wr)) : null,
      prog: T(q('[data-dn-prog-line]', board)), segs: { done: all('[data-dn-seg][data-state="done"]', board).length, now: all('[data-dn-seg][data-state="now"]', board).length, open: all('[data-dn-seg][data-state="open"]', board).length },
      strip: all('[data-dn-seg]', board).map((s) => ({ part: s.getAttribute('data-part'), row: s.getAttribute('data-row'), state: s.getAttribute('data-state') })),
      tiles: all('[data-dn-tile]', board).map((t) => ({ k: t.getAttribute('data-dn-tile'), n: T(q('[data-dn-tile-n]', t)), words: T(q('small', t)) })),
      then: T(q('.then-fold', board)), thenRows: all('.then-fold [data-then-step], .then-fold .row, .then-fold button', board).map(T).slice(0, 8),
      look: T(q('[data-neu-cm-look], .cp-look', board)),
      card: (() => { const a = q('article.hero-card', board); return a ? { h3: T(q('h3', a)), because: T(q('.because', a)), of: T(q('.of', a)), cta: T(q('.cta', a)), mark: T(q('[data-mark-step-done]', a)), text: T(a).slice(0, 600) } : null; })(),
      primary: primary.map((e) => ({ t: T(e), cls: String(e.className).split(/\s+/).slice(0, 3).join('.'), r: rect(e) })),
      heroRect: rect(hero),
    };
  } else out.next = null;
  { const wc = document.getElementById('whats-counted'); out.counted = wc ? wc.innerText.split('\n').map((x) => x.trim()).filter(Boolean) : null; }
  const app = q('.app');
  out.scroll = app ? { sh: app.scrollHeight, ch: app.clientHeight, st: app.scrollTop } : null;
  out.doc = { sh: document.documentElement.scrollHeight, ch: document.documentElement.clientHeight };
  // the same rows as the sidebar draws them, where there is a sidebar (a desktop has no Your plan list)
  out.sideRows = all('.srail [data-side-section], .srail [data-yp-part]').map((e) => ({ row: e.hasAttribute('data-yp-part') ? 'part:' + e.getAttribute('data-yp-part') : e.getAttribute('data-side-section'), beforeDay: e.hasAttribute('data-before-day'), state: (q('[data-yp-state]', e) || { getAttribute: () => null }).getAttribute('data-yp-state') }));
  // the plan screen
  const yp = q('[data-your-plan]');
  out.plan = yp && vis(yp) ? {
    prog: T(q('[data-yp-prog]', yp)),
    rows: all('[data-yp-part], [data-yp-section]', yp).map((e) => ({ k: e.getAttribute('data-yp-part') || e.getAttribute('data-yp-section'), row: e.hasAttribute('data-yp-part') ? 'part:' + e.getAttribute('data-yp-part') : e.getAttribute('data-yp-section'), beforeDay: e.hasAttribute('data-before-day'), name: T(q('.yp-name', e)), state: (q('[data-yp-state]', e) || { getAttribute: () => null }).getAttribute('data-yp-state'), stateText: T(q('[data-yp-state]', e)), next: e.hasAttribute('data-yp-next') })),
  } : null;
  return out;
};
export const snap = (page) => litKeyInPage(page, SNAP);
// The hero's lit keys (Later is the set-aside, never an action), and its primary actions: each distinct lit key. The kind-of-place keys are not an
// allowance any more (owner 12/24/2026: every Next step has ONE lit key; that ask's one is "Not sure yet"): its choices are quiet keys beside it.
export const litKeys = (nx) => ((nx && nx.primary) || []).filter((p) => p.t && !/^later$/i.test(p.t));   // nx.primary is the isLitKey set; the Later filter stays so the pure H1 detector test (primary: [{ t: 'Later' }]) still holds
export const primaryHeroActions = (nx) => [...new Set(litKeys(nx).map((p) => p.t))];
// "What's counted" is the panel behind the strip's door (rebuilt 12/17/2026): a headline ("2 parts still open."), the line under it
// ("The other 6 are set."), the OPEN parts (name, then Open / Needs you / Late, then the reason and the fix), then the SET parts (name,
// then Set / Handled; rows with no state word, like Timeline or a noted clause, are not parts). The parts come back in that order; `said` is what the headline and its line claim, [done, total].
// THE STRIP READS ITS OWN ROWS (owner 12/29/2026, "Approve both": the top bar and the sidebar take their colors from one source). A segment
// no longer means "this basic is set" (that is the count's own line, checked beside it); it wears the state of the row it stands for on Your
// plan. Every segment is held to that row, one segment for each counted part, and at most one is the current part (the accent, whatever its row says).
// ONE PART HAS NO ROW YET: "The moment" (row "celebration") is counted, but Your plan and the sidebar draw no row for it; the owner put that row in
// the next push (12/30/2026). Until then its segment is held to the stored plan: src/lib/phaseProgress.js counts it only when she has said her
// moment, and always as done. Only this part, only under this row name, only while the row is missing: once the row is drawn it is read like any other.
export const ROWLESS = Object.freeze({ moment: { row: 'celebration', want: (stored) => (String((stored && stored.must_have_moment) || '').trim() ? 'done' : null) } });
export const stripFaults = (strip, rows, total, stored) => {
  const out = [];
  if (total != null && strip.length !== total) out.push(strip.length + ' segments for ' + total + ' counted parts');
  if (strip.filter((s) => s.state === 'now').length > 1) out.push('more than one current part');
  for (const s of strip) {
    const r = rows.find((x) => x.row === s.row);
    const alone = !r && Object.hasOwn(ROWLESS, s.part) && ROWLESS[s.part].row === s.row ? ROWLESS[s.part] : null;
    if (alone) {
      const said = alone.want(stored);
      if (s.state !== said) out.push(s.part + ' is ' + s.state + ', the stored plan says ' + (said || 'it is not counted'));
      continue;
    }
    if (!r) { out.push(s.part + ': no row ' + s.row + ' on Your plan'); continue; }
    const want = r.beforeDay || r.state === 'now' ? 'needs' : r.state || 'open';
    if (s.state !== 'now' && s.state !== want) out.push(s.part + ' is ' + s.state + ', its row ' + s.row + ' is ' + want);
  }
  return out;
};
export const countedParts = (lines) => {
  if (!lines) return null;
  const hi = lines.findIndex((l) => /^(\d+ parts? (?:are late|still open)\.|Just .+ is still open\.|.+ is late\.|Everything is (?:set|wrapped up)\.|Nothing is (?:set|handled) yet\.|.+ is the one thing left\.)$/.test(l));
  if (hi < 0) return null;
  const parts = []; let said = null; let inSet = false;
  const other = /^The other (\d+) (?:is|are) (?:set|handled)\.$/.exec(lines[hi + 1] || '');
  const all = /^All (\d+) parts are (?:set|handled)\./.exec(lines[hi + 1] || '');
  for (let j = hi + 1; j < lines.length; j++) {
    const l = lines[j];
    if (/^(Already set|Handled)$/.test(l)) { inSet = true; continue; }
    if (/^(Counted on their own|Protect the moment|Worth a look|Parts are what your plan)/i.test(l)) break;
    if (/^(Open|Needs you|Late)$/.test(l) && parts.length && !inSet) continue;
    if (/^(Set|Handled)$/.test(l) && parts.length) { continue; }
    // a set part is its name and then its state word (Set / Handled). The lines between "Already set" and "Counted on their own" that
    // carry no such word are not parts: the Timeline row ("On track"), the noted clauses ("“at a vineyard” Noted"). Counting them gave
    // the list 2 to 4 more set rows than the strip, measured 12/22/2026 (couples allDone, strip 3 of 6 against list 5 of 8).
    if (inSet) { if (/^(Set|Handled)$/.test(lines[j + 1] || '')) parts.push({ name: l, handled: true }); continue; }
    // an open row: its name is the line right before its state word
    if (/^(Open|Needs you|Late)$/.test(lines[j + 1] || '')) parts.push({ name: l, handled: false });
  }
  const done = parts.filter((p) => p.handled).length;
  if (all) said = [Number(all[1]), Number(all[1])];
  else if (other) said = [Number(other[1]), Number(other[1]) + parts.filter((p) => !p.handled).length];
  else if (/^Nothing is/.test(lines[hi])) said = [0, parts.length];
  return { said, parts, done };
};

// ── checks: one list per cell, written to results/<cell>.json, soft-asserted so a whole matrix finishes ──
export class Cell {
  constructor(id, meta) { this.id = id; this.meta = meta; this.checks = []; this.data = {}; }
  ck(id, what, expected, actual, ok) { const pass = ok === undefined ? JSON.stringify(expected) === JSON.stringify(actual) : !!ok; this.checks.push({ id, what, expected, actual, pass }); expect.soft(pass, `${this.id} ${id} ${what}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`).toBe(true); return pass; }
  note(k, v) { this.data[k] = v; }
  save() { fs.writeFileSync(RES + this.id.replace(/[^\w.-]+/g, '_') + '.json', JSON.stringify({ id: this.id, meta: this.meta, data: this.data, checks: this.checks }, null, 1)); }
  get failed() { return this.checks.filter((c) => !c.pass); }
}
export const num = (s, re) => { const m = s && re.exec(s); return m ? Number(m[1].replace(/,/g, '')) : null; };
