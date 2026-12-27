// ─── A STATUS LIGHT IS PAINTED IN ITS OWN TONE (review of the one-dot recipe, 12/27/2026) ─────────────────────────────────────────
// src/neu-dot.css paints with !important, so one of its selectors can outrank a state rule of another color: a "Locked in" vendor with
// the deposit unpaid turned green when opened. Each row is a place two rules compete for one light; the tone painted there is read from
// the built app's own stylesheets, in light and dark. Amber means something is owed and no other rule may paint over it.
import fs from 'node:fs';
import { test, expect } from './fixtures.mjs';
import { VPS, open } from './dotDomeFixture.mjs';

// [what it is, markup with data-t on the light's element, pseudo-element (null: the element), tone]. The tones are the ones the app
// painted before the recipe reached these lights (2d3717ec2), read by this spec; the owed pill is what it broke.
const el = (name, html, pseudo, tone) => [name, html, pseudo, tone];
// an open vendor whose class says "good" or "mid" still takes amber when data-vstate says owed; "mid" is the hiring card's amber pill
const pillTone = (open_, cls, state) => cls === 'mid' || state === 'needs' || state === 'now' ? 'amber' : state === 'done' || (open_ && cls === 'good') ? 'green' : 'gray';
const pill = (open_, cls, state) => el(`booking pill ${cls || 'plain'} ${state}, card ${open_ ? 'open' : 'closed'}`,
  `<div class="vcard${open_ ? ' open' : ''}"><div class="vc-sub"><button data-t class="vc-pill ${cls}" data-vstate="${state}">x</button></div></div>`, '::before', pillTone(open_, cls, state));
const pick = (name, inner, tone) => el('status picker, ' + name, `<div class="vcard open"><div class="vc-statuspick">${inner}</div></div>`, '::before', tone);
const each = (name, html, pseudo, cases) => cases.map(([v, tone]) => el(`${name} ${v}`, html(v), pseudo, tone));
const span = (cls) => (v) => `<span data-t class="${cls} ${v}"></span>`;
const ROWS = [
  ...[false, true].flatMap((o) => ['good', 'mid', ''].flatMap((c) => ['needs', 'done', 'now', 'open'].map((s) => pill(o, c, s)))),
  pick('the current step', '<button data-t class="vc-pill" aria-pressed="true">x</button><button class="vc-pill">y</button>', 'blue'),
  pick('the last step, current', '<button class="vc-pill">w</button><button data-t class="vc-pill" aria-pressed="true">x</button>', 'green'),
  pick('a step behind', '<button data-t class="vc-pill">x</button><button class="vc-pill" aria-pressed="true">y</button>', 'green'),
  ...each('vendor chip', (t) => `<div class="vcard open"><div class="vc-chips"><span data-t class="vc-chip ${t}">x</span></div></div>`, '::before', [['warn', 'amber'], ['ok', 'green'], ['quiet', 'no light']]),
  ...each('hiring dot', span('neu-hr-dot'), null, [['', 'gray'], ['is-done', 'green'], ['is-now', 'blue']]),
  ...each('hiring light', span('neu-hr-light'), null, [['', 'gray'], ['is-ok', 'green'], ['is-now', 'blue'], ['is-next', 'blue'], ['is-needs', 'amber']]),
  ...each('hiring key', (d) => `<button data-t class="neu-hr-lit" ${d}>x</button>`, '::before', [['', 'blue'], ['disabled', 'gray']]),
  ...each('pay key', (d) => `<button data-t class="mini neu-pay-go" ${d}>x</button>`, '::before', [['', 'blue'], ['disabled', 'gray']]),
  ...each('invite light', span('neu-iv-led'), null, [['', 'blue'], ['is-off', 'gray']]),
  // the warning mini keys are row links, never pressed, so the two looks cannot meet on one key
  el('pressed mini key', '<button data-t class="mini" aria-pressed="true">x</button>', '::before', 'blue'),
  el('warning mini key', '<button data-t class="mini" style="color: var(--warn)">x</button>', '::before', 'amber'),
  ...each('way back', (c) => `<div data-t class="neu-cut ${c}">x</div>`, '::before', [['is-safe', 'green'], ['is-trade', 'amber']]),
  ...each('way back dot', (c) => `<div class="neu-cut ${c}"><span data-t class="neu-cut-dot"></span></div>`, null, [['', 'gray'], ['is-picked', 'blue']]),
  ...['x', 'Budget'].flatMap((l) => each(`option dot in ${l}`, (c) => `<div class="optlist" aria-label="${l}"><button class="optrow ${c}"><span data-t class="optdot"></span></button></div>`, null, [['', 'gray'], ['on', 'blue']])),
  ...each('radio', (a) => `<div class="gk gk-v2"><button ${a}><span data-t class="radio"></span></button></div>`, '::after', [['', 'no light'], ['aria-checked="true"', 'blue'], ['data-picked', 'blue']]),
  ...each('gate value', (c) => `<div class="gk"><span data-t class="val ${c}">x</span></div>`, '::before', [['ok', 'green'], ['next', 'blue'], ['warn', 'amber'], ['warnv', 'amber']]),
  ...each('money status', (v) => `<span data-t class="fstat-v" data-status="${v}">x</span>`, '::before', [['settled', 'green'], ['overdue', 'amber']]),
  ...each('day-before row', (v) => `<div class="day-node" data-day-before><div data-t class="db-row" data-db="${v}">x</div></div>`, '::before', [['done', 'green'], ['needs', 'amber'], ['', 'none']]),
  ...each('week chip', (v) => `<div class="wchip" data-wstate="${v}"><span data-t class="wl">x</span></div>`, '::before', [['done', 'green'], ['needs', 'amber'], ['', 'gray']]),
  ...each('list radio', (v) => `<div class="sl-row" role="radio" aria-checked="${v}"><span data-t class="nr-l">x</span></div>`, '::before', [['true', 'blue'], ['false', 'gray']]),
  ...each('toast eyebrow', (c) => `<div class="toast ${c}"><div data-t class="toast-eye">x</div></div>`, '::before', [['', 'blue'], ['ok', 'blue']]),
];

// A lazy part brings its own stylesheet: load every built one, so a light is read with the rules its page would have.
// The build is read when a test runs, never when the file is loaded: `playwright test --list` runs with no dist.
const loadAll = (page) => page.evaluate(async (files) => {
  const have = [...document.querySelectorAll('link[rel=stylesheet]')].map((l) => l.href);
  const dir = have.find((h) => /assets\/index-/.test(h)).replace(/[^/]*$/, '');
  await Promise.all(files.filter((f) => !have.includes(dir + f)).map((f) => new Promise((ok, no) => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = dir + f; l.onload = ok; l.onerror = no; document.head.appendChild(l); })));
}, fs.readdirSync(new URL('../dist/assets/', import.meta.url)).filter((f) => f.endsWith('.css')));

const toneOf = (page, rows) => page.evaluate((rows) => {
  const cv = document.createElement('canvas'); cv.width = cv.height = 1; const cx = cv.getContext('2d', { willReadFrequently: true });
  const tone = (css) => { cx.clearRect(0, 0, 1, 1); cx.fillStyle = css; cx.fillRect(0, 0, 1, 1); const [r, g, b, a] = cx.getImageData(0, 0, 1, 1).data;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b); if (a < 100) return 'none'; if (mx - mn < 60) return 'gray';
    const h = (60 * (mx === r ? ((g - b) / (mx - mn)) % 6 : mx === g ? (b - r) / (mx - mn) + 2 : (r - g) / (mx - mn) + 4) + 360) % 360;
    return h < 60 ? 'amber' : h < 180 ? 'green' : h < 260 ? 'blue' : 'other ' + Math.round(h); };
  const box = document.createElement('div'); document.querySelector('[data-neu]').appendChild(box);
  const out = rows.map(([name, html, pseudo]) => { box.innerHTML = html; const e = box.querySelector('[data-t]'); const c = getComputedStyle(e, pseudo);
    return name + ': ' + (pseudo && (c.content === 'none' || c.content === 'normal') ? 'no light' : tone(c.backgroundColor)); });
  box.remove(); return out;
}, rows);

for (const theme of ['light', 'dark']) {
  test(`every status light is painted in its own tone, ${theme}`, async ({ page }) => {
    await open(page, VPS[0], theme);
    await loadAll(page);
    const got = await toneOf(page, ROWS);
    expect(got).toEqual(ROWS.map((r) => r[0] + ': ' + r[3]));
  });
}
