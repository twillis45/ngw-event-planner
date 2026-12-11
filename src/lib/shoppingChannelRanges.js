// ─── "Buy it at" ranges for one opened line (SH3) ─────────────────────────────
//
// What this line would count at if the host tapped each store chip, read from the
// plan engine itself (never a number written here): the plan is built once with
// each store picked on this one line (event.foodWhere[id]) and this line's
// low/high is read back. So the range beside a chip is exactly what tapping the
// chip would put in the total.
//
// WHEN THERE IS NOTHING TO SHOW, THERE IS NOTHING. The engine has researched
// per-channel prices for protein lines only; for every other line the pick moves
// nothing (no sourced per-store data for produce or supplies). A channel is
// listed only when picking it moves the line off the unpicked figure, or when it
// is the store the line is already at; and the list is returned only when two or
// more channels end up with different ranges. Otherwise [] and the screen shows
// no row at all. A line that was swapped keeps its own range (a swap re-prices
// it), so it also returns []. PURE: the plan builder is passed in.

const TIER_RE = { costco: /costco|warehouse|bulk/i, butcher: /butcher/i, grocery: /grocery/i };
const isChannel = (w) => Object.values(TIER_RE).some((re) => re.test(String(w || '')));
const r = (n) => Math.round(Number(n) || 0);

/**
 * @param {object} args
 * @param {object} args.event       the plan
 * @param {object} args.line        the opened line (id, swappedFrom, where)
 * @param {string|null} args.buyingAt  the store the line is at now
 * @param {(ev:object)=>{list:object[]}} args.buildPlan  playbookFoodPlan with the shell's price factors
 * @returns {{where:string, low:number, high:number}[]}
 */
export function channelRanges({ event, line, buyingAt, buildPlan }) {
  if (!line || !line.id || line.swappedFrom || typeof buildPlan !== 'function') return [];
  const wheres = (Array.isArray(line.where) ? line.where : []).filter(isChannel);
  if (wheres.length < 2) return [];
  const figure = (ev) => {
    let plan; try { plan = buildPlan(ev); } catch { return null; }
    const l = ((plan && plan.list) || []).find((x) => x && x.id === line.id);
    return l && Number(l.high) > 0 ? { low: r(l.low), high: r(l.high) } : null;
  };
  const without = { ...(event.foodWhere || {}) };
  delete without[line.id];
  const base = figure({ ...event, foodWhere: without });
  if (!base) return [];
  const out = [];
  for (const w of wheres) {
    const f = figure({ ...event, foodWhere: { ...without, [line.id]: w } });
    if (!f) continue;
    if (f.low !== base.low || f.high !== base.high || w === buyingAt) out.push({ where: w, low: f.low, high: f.high });
  }
  const distinct = new Set(out.map((c) => c.low + '-' + c.high));
  return out.length >= 2 && distinct.size >= 2 ? out : [];
}
