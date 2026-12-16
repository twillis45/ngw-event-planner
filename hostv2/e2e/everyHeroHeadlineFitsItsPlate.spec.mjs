// ─── EVERY HERO HEADLINE FITS ITS PLATE (owner 12/16/2026, the 125-render survey of every playbook's Next step hero) ───────────────────
// The branch spec (theHeroHeadlineIsShort) counts lines and alignment but never looks at WHERE a line breaks, so 12 flawed headlines passed
// the census. This spec measures them in a real browser, the way the eye reads them, one character at a time (a Range per character gives
// the real line each one sits on, so no height / line-height guess). At 1440x900 and 390x844, dark, on the headlines the survey flagged
// (a sentence 57 characters long that wrapped to 4 lines at 390; hyphenated words cut at the hyphen; a last line of one short word) and
// on a dozen others (a decision, a step, a food hub). For every headline:
//   1. at most 3 lines (the branch's constant, HERO_HEAD_MAX 60 = three lines in the plate), at 1440 and at 390;
//   2. no word is split across two lines: every whitespace-delimited token, hyphenated compounds included, sits on ONE line, so there is no
//      cut at a hyphen and no cut inside a word (this also proves an ellipsis never lands mid-word, since "…" is only ever appended to a token);
//   3. the last line is not an orphan: it has two or more words, or (one word) it is at least 40 percent as wide as the headline's widest line;
//   4. the headline sits inside its plate (the .hzone / .escreen box), is not clipped, and the page does not scroll sideways.
// HERO_FINAL_MUTATE=wrap sets `text-wrap: wrap` and 30px on the headline (the red proof that the orphan guard fires without `text-wrap: balance`).
// HERO_FINAL_PHASE=before|after writes every number to review-artifacts/hero-copy-final/rows/<phase>/; HERO_FINAL_SHOTS=<dir> writes crops.
import fs from 'node:fs';
import { test, expect, settled, dateIn } from './fixtures.mjs';

const PHASE = process.env.HERO_FINAL_PHASE || '';
const ROWS = new URL('../review-artifacts/hero-copy-final/rows/' + (PHASE || 'run') + '/', import.meta.url).pathname;
if (PHASE) fs.mkdirSync(ROWS, { recursive: true });
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const g = (n, rsvp) => ({ id: 'g' + n, name: 'Guest Number' + n, rsvp, email: 'g' + n + '@example.com' });
const base = (o) => ({ createdAt: new Date(Date.now() - 30 * 864e5).toISOString(), guestMode: 'list', guestEstimate: 6, guestCountSource: 'host', guests: Array.from({ length: 6 }, (_, i) => g(i, i < 3 ? 'Yes' : 'Pending')), vendors: [], budget: [], timeline: [], venue: 'The Grange Hall', venueAddress: '42 Elm Ct, Springfield, VA 22150', venueCity: 'Springfield, VA', totalBudget: 2000, ...o });
const only = (id, task) => [{ id: `pbt-${id}-${task}`, task, leadDays: 30, week: '4 weeks out', done: false, owner: '', category: 'planning', phase: 'planning' }];
// a plan of `type` whose only open step is playbook step `task` (the headline is that step's own words), or, with no task, the plan as it
// comes: the type's own first ask (the food hubs are this kind)
const seed = (type, task, days = 40) => { const id = 'p-' + slug(type) + (task ? '-' + slug(task) : ''); return base({ id, name: type + ' plan', type, date: dateIn(days), ...(task ? { timeline: only(id, task) } : {}) }); };
// FLAGGED by the survey: 4 lines at 390, a split hyphen, an orphan, or (the last three) a centered headline over left lines.
// Each is a plan of that type whose only open step is the playbook's longest one, a week out: that is when the long decision question
// (not the food hub's "Make the food calls.") is the hero. [type, the step, days out]. Watch Party's long question ("Are you feeding everybody, or
// are guests bringing a dish?") leads from five days out, Dinner Party's, Fish Fry's and New Year's Eve's from a week out.
const ANSWERED = (ids) => Object.fromEntries((ids || []).map((d) => [d, 'decided']));  // foodChoices[id]: the one place the host's picks live
const DECIDE = [
  ['Watch Party', 't_continuous_reset', 4], ["New Year's Eve Party", 't_morning_coffee', 7], ['Fish Fry', 't_fryer', 7],
  ['Vow Renewal', 't_reset', 14], ['Sweet 16', 't_dj_brief', 40], ['Anniversary', 't_after_share_show', 40], ['Dinner Party', 't_reset', 7],
];
// the plan as it comes: Birthday close to the day says "Settle your decisions." (a bundle); the food hubs say "Make the food calls." / "Who has a food allergy?"
const NATURAL = [['Birthday', 6], ['Anniversary'], ['Game Night'], ['Housewarming']];
// OTHERS: the long ones (3 lines at 1440 in the survey) and a spread of types
const OTHERS = [
  ['Crab Feast', 't_clean'], ['Halloween Party', 't_candy'], ['Housewarming', 't_invite'], ['Low Country Boil', 't_heat'], ['Thanksgiving Hosting', 't_fryer_safety'],
  ['Quinceañera', 't_ceremony_items'], ['Bachelor Party', 't_prep_protein'], ['Repast', 't_keepsakes_list'], ['Crawfish Boil', 't_nonperish'], ['Wedding', 't_after_rentals'],
  ['Kwanzaa Gathering', 't_ceremony'], ['Couples Trip', 't_passport_valid'],
];
// A STEP HEADLINE CUT AT A WORD ("…") IS NOT REACHED HERE: in every plan tried (every decision answered, allergies noted, 1 to 150 days out, 20 types), a
// decision, the food hub or a generic ask ("Do the shopping.") leads, never a playbook step's own words. The cut is proved without a browser instead:
// test/heroHeadlineNeverCutsMidWord.test.mjs runs every playbook step through the builder.
const VPS = [{ w: 1440, h: 900 }, { w: 390, h: 844 }];
const THEME = 'dark';

const boot = async (page, ev, vp) => {
  await page.setViewportSize({ width: vp.w, height: vp.h });
  await page.route('https://e2e-mock.invalid/**', (r) => r.fulfill({ status: 200, json: { ok: true } }));
  await page.addInitScript(([e, th]) => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id); localStorage.setItem('ngw-theme', th);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, [ev, THEME]);
  await page.goto('./?neu=1&noanalytics=1&theme=' + THEME); await settled(page); await page.waitForTimeout(1200);
  if (await page.locator('[data-neu-calm-go]').count()) await page.locator('[data-neu-calm-go]').click();
  await expect(page.locator('h2.ask').first()).toBeVisible({ timeout: 15000 }); await page.waitForTimeout(900);
};

// one character at a time: the line (by top) each non-space character sits on
const measure = (page) => page.evaluate(() => {
  const h = document.querySelector('h2.ask');
  const chars = []; const w = document.createTreeWalker(h, NodeFilter.SHOW_TEXT); let n; let idx = 0; let text = '';
  while ((n = w.nextNode())) for (let i = 0; i < n.data.length; i++) {
    const ch = n.data[i]; text += ch;
    if (/\s/.test(ch)) { idx++; continue; }
    const r = document.createRange(); r.setStart(n, i); r.setEnd(n, i + 1);
    const b = r.getClientRects()[0]; if (b) chars.push({ i: idx, ch, top: Math.round(b.top), left: b.left, right: b.right });
    idx++;
  }
  const tops = []; for (const c of chars) if (!tops.some((t) => Math.abs(t - c.top) < 6)) tops.push(c.top);
  tops.sort((a, b) => a - b);
  const lineOf = (c) => tops.findIndex((t) => Math.abs(t - c.top) < 6);
  const lines = tops.map(() => ({ from: Infinity, to: -1, left: Infinity, right: -Infinity }));
  for (const c of chars) { const l = lines[lineOf(c)]; l.from = Math.min(l.from, c.i); l.to = Math.max(l.to, c.i); l.left = Math.min(l.left, c.left); l.right = Math.max(l.right, c.right); }
  const lineText = lines.map((l) => text.slice(l.from, l.to + 1).trim());
  const lineW = lines.map((l) => l.right - l.left);
  // every whitespace-delimited token on ONE line (a compound with a hyphen is one token; so is a word an overflow rule might cut)
  const split = []; const re = /\S+/g; let m;
  while ((m = re.exec(text))) { const cs = chars.filter((c) => c.i >= m.index && c.i < m.index + m[0].length); if (cs.length && new Set(cs.map(lineOf)).size > 1) split.push(m[0]); }
  const lastWords = lineText.length ? lineText[lineText.length - 1].split(/\s+/).filter((t) => /[\p{L}\p{N}]/u.test(t)).length : 0;  // a bare "/" or "—" is not a word
  const widest = Math.max(0, ...lineW);
  const plate = h.closest('.hzone') || h.closest('.escreen') || h.parentElement; const pr = plate.getBoundingClientRect(); const hr = h.getBoundingClientRect();
  const cs = getComputedStyle(h);
  return { text: text.trim(), fs: parseFloat(cs.fontSize), textWrap: cs.textWrap || cs.getPropertyValue('text-wrap'), lineCount: lines.length, lines: lineText, lineW: lineW.map((x) => Math.round(x)),
    split, lastWords, lastRatio: widest ? lineW[lineW.length - 1] / widest : 1, hasEllipsis: /…/.test(text),
    insidePlate: hr.left >= pr.left - 1 && hr.right <= pr.right + 1, plate: [Math.round(pr.left), Math.round(pr.right)], head: [Math.round(hr.left), Math.round(hr.right)],
    clipped: h.hasAttribute('data-ask-box') || (cs.overflowY !== 'visible' && h.scrollHeight > h.clientHeight + 1) || (cs.overflowX !== 'visible' && h.scrollWidth > h.clientWidth + 1), pageScrollW: document.documentElement.scrollWidth, vw: innerWidth,
    askAlign: cs.textAlign, leaves: [...(h.closest('.escreen') || plate).querySelectorAll('.truth, p.because, .hero-card h3, .hero-card .because')].filter((e) => e.getClientRects().length).map((e) => e.className + ':' + getComputedStyle(e).textAlign) };
});

const CASES = [
  ...DECIDE.map(([type, task, days, ids]) => ({ type, task, ev: { ...seed(type, task, days), ...(ids ? { foodChoices: ANSWERED(ids) } : {}) }, label: task + ' (' + days + ' days out)' })),
  ...NATURAL.map(([type, days]) => ({ type, task: '', ev: seed(type, '', days), label: '(natural)' })),
  ...OTHERS.map(([type, task]) => ({ type, task, ev: seed(type, task), label: task })),
];
for (const { type, task, ev, label } of CASES) for (const vp of VPS) {
  test(`hero headline fits its plate: ${type} ${label}, ${THEME}, ${vp.w}x${vp.h}`, async ({ page }) => {
    await boot(page, ev, vp);
    if (process.env.HERO_FINAL_MUTATE === 'wrap') { await page.evaluate(() => { const h = document.querySelector('h2.ask'); h.style.setProperty('text-wrap', 'wrap', 'important'); h.style.setProperty('font-size', '30px', 'important'); }); await page.waitForTimeout(300); }
    const m = await measure(page);
    if (PHASE) fs.writeFileSync(ROWS + slug(type + ' ' + (task || 'natural') + (ev.foodChoices ? ' answered' : '')) + '-' + vp.w + '.json', JSON.stringify({ type, task, vp: vp.w, ...m }, null, 1));
    if (process.env.HERO_FINAL_SHOTS) { fs.mkdirSync(process.env.HERO_FINAL_SHOTS, { recursive: true }); await page.screenshot({ path: process.env.HERO_FINAL_SHOTS + `/${PHASE || 'run'}-${slug(type)}-${task ? slug(task) : 'natural'}${ev.foodChoices ? '-answered' : ''}-${vp.w}.png` }); }
    const said = `"${m.text}" at ${m.fs}px, ${m.lineCount} lines ${JSON.stringify(m.lines)}`;
    expect.soft(m.lineCount, `at most 3 lines: ${said}`).toBeLessThanOrEqual(3);
    expect.soft(m.split, `no word is split across lines (a hyphenated word stays whole): ${said}`).toEqual([]);
    // No line starts with a slash (Dinner Party 390: "or buffet" / "/ family-style?"): the slash stays with the word before it.
    expect.soft(m.lines.filter((l, i) => i > 0 && /^\//.test(l)), `no line starts with "/": ${said}`).toEqual([]);
    if (m.lineCount > 1) expect.soft(m.lastWords >= 2 || m.lastRatio >= 0.4, `the last line is not an orphan (${m.lastWords} word, ${(m.lastRatio * 100).toFixed(0)}% of the widest line): ${said}`).toBe(true);
    expect.soft(m.insidePlate, `the headline sits inside its plate: headline ${m.head} plate ${m.plate}`).toBe(true);
    expect.soft(m.clipped, `the headline is not clipped: ${said}`).toBe(false);
    expect.soft(m.pageScrollW, 'the page does not scroll sideways').toBeLessThanOrEqual(m.vw);
  });
}
