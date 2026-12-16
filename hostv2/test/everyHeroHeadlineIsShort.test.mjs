// ─── EVERY HEADLINE THE NEXT STEP HERO CAN SPEAK FITS ITS PLATE (owner 12/16/2026: "does this copy fit nicely") ───
// The Cancun budget step read "Sit down together and decide the budget before you pick the destination: a number you both agree to and will
// stick to" (115 characters) as the display headline: five lines, a paragraph over the budget and the keys. The board (canvas NV1-D) sets
// "Shop the list." in 46px type, centered, in a 576px plate: about 23 characters a line. HERO_HEAD_MAX (heroAsk.js) is the one limit: 60
// characters, three lines in that plate (measured in e2e/theHeroHeadlineIsShort.spec.mjs).
//
// THE CENSUS CALLS THE REAL BUILDERS, not a list: every playbook step through heroAskFor's step branch (937 today), every authored decision ask
// and every wording the ask table owns. A longer string fails here naming the string and its file.
// RATCHET: a step with no clause that fits has its words cut at a word and ends in an ellipsis; the number of those can only fall
// (heroHeadlineBaseline.json: author the step's act in its first clause, then lower the baseline by hand).
import { test, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ALL_PLAYBOOKS, playbookDecisionBoard } from '@app/lib/playbooks';
import { heroAskFor, ASK_KINDS, VENDOR_ASK_VERBS, HERO_HEAD_MAX } from '@app/lib/heroAsk';
import { questionFrom, normalizeAsk } from '@app/lib/askVoice';

const here = path.dirname(fileURLToPath(import.meta.url));
const DATA = path.resolve(here, '../../src/lib/playbooks/data');
const files = fs.readdirSync(DATA).filter((f) => f.endsWith('.js')).map((f) => [f, fs.readFileSync(path.join(DATA, f), 'utf8')]);
const fileOf = (needle) => { const k = String(needle).replace(/[….]+$/, '').slice(0, 40); const hit = files.find(([, s]) => s.includes(k)); return hit ? 'src/lib/playbooks/data/' + hit[0] : 'src/lib/heroAsk.js'; };
const iso = (d) => { const x = new Date(); x.setHours(12, 0, 0, 0); x.setDate(x.getDate() + d); return x.toISOString().slice(0, 10); };

const census = () => {
  const out = [];
  for (const pb of ALL_PLAYBOOKS) {
    for (const t of (pb.tasks || [])) {
      const label = String(t.label || t.task || t.title || ''); if (!label) continue;
      out.push({ kind: 'step', who: pb.type + '/' + t.id, text: heroAskFor({ taskId: t.id, category: 'decision', title: label.replace(/\.+$/, '') + '.', stepTitle: label }, {}), src: label });
    }
    const seen = new Set();
    for (const d of [180, 60, 30]) {
      const b = playbookDecisionBoard({ id: 'e', type: pb.type, date: iso(d), venue: 'The Hall', venueCity: 'Santa Fe, NM', guestMode: 'count', guestCount: 40, totalBudget: 8000 });
      for (const r of [...b.open, ...b.locked, ...b.deferred]) { if (seen.has(r.id)) continue; seen.add(r.id); out.push({ kind: 'decision', who: pb.type + '/' + r.id, text: normalizeAsk(r.ask) || questionFrom(r.label), src: r.ask || r.label }); }
    }
  }
  for (const [k, v] of Object.entries(ASK_KINDS)) out.push({ kind: 'ask-kind', who: k, text: v, src: v });
  for (const [k, v] of Object.entries(VENDOR_ASK_VERBS)) for (const noun of ['caterer', 'DJ', 'photographer', 'videographer', 'florist', 'venue', 'rentals', 'bartender', 'baker', 'driver', 'vendor']) out.push({ kind: 'vendor-kind', who: k + '/' + noun, text: v + ' your ' + noun + '.', src: v });
  return out;
};
const all = census();

test('(premise) the census reaches every producer', () => {
  expect(all.filter((e) => e.kind === 'step').length).toBeGreaterThan(900);
  expect(all.filter((e) => e.kind === 'decision').length).toBeGreaterThan(400);
  expect(all.every((e) => typeof e.text === 'string' && e.text.length > 0)).toBe(true);
});
test('every headline is at most HERO_HEAD_MAX characters', () => {
  const over = all.filter((e) => e.text.length > HERO_HEAD_MAX).map((e) => `${e.who} (${e.text.length}): "${e.text}" in ${fileOf(e.src)}`);
  expect(over).toEqual([]);
});
test('the Cancun budget step reads as its act, and the rest of its words stay in its label', () => {
  const s = all.find((e) => e.who === 'Couples Trip/t_budget');
  expect(s.text).toBe('Decide the budget together first.');
  expect(s.src).toContain('a number you both agree to');
});
test('RATCHET: steps whose first clause did not fit and were cut at a word can only fall', () => {
  const base = JSON.parse(fs.readFileSync(path.join(here, 'heroHeadlineBaseline.json'), 'utf8')).cutAtAWord;
  const cut = all.filter((e) => e.kind === 'step' && /…$/.test(e.text));
  expect(cut.length, 'steps cut at a word: ' + cut.slice(0, 5).map((e) => e.who).join(', ') + ' …; author the act in the first clause, then lower the baseline').toBeLessThanOrEqual(base);
  expect(base - cut.length, 'the baseline is above today (' + cut.length + '): lower heroHeadlineBaseline.json to it').toBeLessThan(1);
});
