// ─── THE STEP'S SENTENCE (canvas W4, W9) ──────────────────────────────────────────
// What the next step says under its title, from counts the page already holds: PURE.
// `s` is foodPathState; `items` is the plan's list (lines with item, low, high and `got`/`skipped` flags the caller resolved).
import { mealsOpenLine } from './dietRows';

const join = (xs) => (xs.length > 1 ? xs.slice(0, -1).join(', ') + ' and ' + xs[xs.length - 1] : xs[0] || '');

export function foodStepWhy(step, s, items = []) {
  const st = s || {};
  if (step === 'diet') {
    const quiet = Number(st.dietSilent) || 0;
    const parts = [st.dietLine ? st.dietLine + ' so far' : null, quiet > 0 ? quiet + (quiet === 1 ? ' hasn’t said' : ' haven’t said') : null, mealsOpenLine(st.mealsOpen) || null].filter(Boolean);
    return parts.length ? parts.join('; ') + '.' : 'Nothing noted yet.';
  }
  if (step === 'bring') return 'Raised: someone’s bringing it. Sunken: no one yet.';
  if (step === 'list' || step === 'bought') {
    if (!(st.lines > 0)) return null;
    const left = (items || []).filter((it) => it && it.item && !it.got && !it.skipped)
      .sort((a, b) => (Number(b.high) || 0) - (Number(a.high) || 0));
    const head = (st.bought || 0) + ' of ' + st.lines + ' bought.';
    if (!left.length) return head;
    return left.length <= 3 ? head + ' ' + join(left.map((x) => x.item)) + ' are left.'
      : head + ' Biggest to buy: ' + join(left.slice(0, 3).map((x) => x.item)) + '.';
  }
  return null;
}

/** W9: the money under the bought bar. `paid` is what the host entered (a locked price) on lines still on the list; `left` is the middle of the range of each line not yet bought that has no price entered. null when no line has any price. */
export function boughtMoney(items = []) {
  const live = (items || []).filter((it) => it && !it.skipped);
  const priced = live.some((it) => it.locked != null || Number(it.low) || Number(it.high));
  if (!priced) return null;
  const paid = live.reduce((t, it) => t + (it.locked != null ? Number(it.locked) || 0 : 0), 0);
  const left = live.filter((it) => !it.got && it.locked == null).reduce((t, it) => t + ((Number(it.low) || 0) + (Number(it.high) || 0)) / 2, 0);
  return { paid: Math.round(paid * 100) / 100, left: Math.round(left * 100) / 100 };
}
