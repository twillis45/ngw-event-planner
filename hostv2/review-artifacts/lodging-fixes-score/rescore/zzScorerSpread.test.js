const fs = require('fs');
const { playbookChecklist } = require('../playbooks');
const SEEDS = JSON.parse(fs.readFileSync('/private/tmp/claude-501/s/510490168880/scratchpad/lodging-score-out/seeds/seeds.json', 'utf8'));
const clone = (o) => JSON.parse(JSON.stringify(o));
const iso = (d) => d.toISOString().slice(0, 10);
const addDays = (s, n) => { const d = new Date(s + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return iso(d); };
test('spread', () => {
  const out = {};
  const cases = [['group82', SEEDS.group, '2026-12-14T17:00:00.000Z', '2027-03-06'], ['couple178', SEEDS.couple, '2026-12-14T17:00:00.000Z', '2027-06-10'],
    ['runway3', SEEDS.group, '2026-12-14T17:00:00.000Z', '2026-12-17'], ['runway0', SEEDS.group, '2026-12-14T17:00:00.000Z', '2026-12-14'], ['pastEvent', SEEDS.group, '2026-12-14T17:00:00.000Z', '2026-11-01'],
    ['runway20', SEEDS.group, '2026-12-14T17:00:00.000Z', '2027-01-03'], ['nonTripLate', { ...SEEDS.group, type: 'Birthday', isDestination: false }, '2026-12-14T17:00:00.000Z', '2026-12-24']];
  for (const [k, base, createdAt, date] of cases) {
    const ev = clone(base); ev.createdAt = createdAt; ev.date = date; ev.endDate = addDays(date, 3); ev.timeline = []; ev.lodging = undefined; ev.lodgingOptions = []; ev.budget = [];
    let rows; try { rows = playbookChecklist(ev) || []; } catch (e) { out[k] = 'ERR ' + e.message; continue; }
    const raw = clone(ev); raw.createdAt = undefined; const rawRows = playbookChecklist(raw) || [];
    const lead = rows.filter((r) => typeof r.leadDays === 'number').map((r) => r.leadDays);
    const rawLead = Object.fromEntries(rawRows.map((r) => [r.id, r.leadDays]));
    const runway = Math.round((new Date(date + 'T12:00:00Z') - new Date('2026-12-14T12:00:00Z')) / 864e5);
    const early = rows.filter((r) => typeof r.leadDays === 'number' && r.leadDays <= -1 * Math.max(runway, 0) - 0.01 && rawLead[r.id] < -runway);
    // order check: among rows that were capped (raw lead below -runway), is the relative authored order preserved in leadDays (non-decreasing)?
    const cappedRows = rows.filter((r) => typeof r.leadDays === 'number' && rawLead[r.id] != null && rawLead[r.id] < -runway);
    const ordered = cappedRows.every((r, i, a) => i === 0 || a[i - 1].leadDays <= r.leadDays + 1e-9 || rawLead[a[i - 1].id] > rawLead[r.id] ? true : a[i - 1].leadDays <= r.leadDays);
    const rawOrder = cappedRows.map((r) => rawLead[r.id]); const newOrder = cappedRows.map((r) => r.leadDays);
    const authoredMonotone = rawOrder.every((v, i, a) => i === 0 || a[i - 1] <= v); // raw sorted early->late
    const newMonotone = newOrder.every((v, i, a) => i === 0 || a[i - 1] <= v);
    const dist = {}; newOrder.forEach((v) => { dist[v] = (dist[v] || 0) + 1; });
    out[k] = { runway, nRows: rows.length, nCapped: cappedRows.length, minLead: Math.min(...lead), maxLead: Math.max(...lead), earliestDue: Math.min(...lead) , cappedLeadDistribution: dist, authoredMonotone, newMonotone, pastEventLeads: lead.filter((v) => v > 0).length, rawMin: Math.min(...Object.values(rawLead).filter((v) => typeof v === 'number')) };
  }
  fs.writeFileSync('/private/tmp/claude-501/s/510490168880/scratchpad/lodging-score-out/spread-re.json', JSON.stringify(out, null, 1));
});
