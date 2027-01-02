// ─── A HEADLINE CUT WITH AN ELLIPSIS IS CUT AT A WORD (owner 12/16/2026, "does this copy fit nicely") ───────────────────────────────────
// A step whose first sentence is past HERO_WHOLE_MAX, with no clause that fits HERO_HEAD_MAX, has its words cut and a "…" appended (heroAsk.js heroHeadline). No browser plan
// reaches that headline (a decision or the food hub always leads: e2e/everyHeroHeadlineFitsItsPlate.spec.mjs), so the cut is proved on the builder:
// for every playbook step, a headline that ends in "…" is a prefix of the step's own words and the next character there is a space, never a letter
// (no "Confirm headcount; verify the game channel/stre…").
import { test, expect } from 'vitest';
import { ALL_PLAYBOOKS } from '@app/lib/playbooks';
import { heroAskFor } from '@app/lib/heroAsk';

const cuts = [];
for (const pb of ALL_PLAYBOOKS) for (const t of (pb.tasks || [])) {
  const label = String(t.label || t.task || t.title || ''); if (!label) continue;
  // Since 1/2/2027 a step is cut only past HERO_WHOLE_MAX, so each step is also read run on with itself: the cut is proved on as many words as before.
  const bare = label.replace(/\.+$/, '').trim();
  const plain = bare.replace(/[:;,()—–“”".!?]/g, ' ').replace(/\s+/g, ' ').trim();
  for (const words of [bare, plain + ' and ' + plain]) {
    const text = heroAskFor({ taskId: t.id, category: 'decision', title: words + '.', stepTitle: words }, {});
    if (/…$/.test(text)) cuts.push({ who: pb.type + '/' + t.id, stem: text.slice(0, -1), label: words });
  }
}

test('(premise) the census reaches the cut headlines', () => { expect(cuts.length).toBeGreaterThan(100); });
test('every cut headline is a prefix of the step ending at a whole word', () => {
  const bad = cuts.filter((c) => !(c.label.startsWith(c.stem) && /\s/.test(c.label.charAt(c.stem.length)))).map((c) => `${c.who}: "${c.stem}…" of "${c.label}"`);
  expect(bad).toEqual([]);
});
