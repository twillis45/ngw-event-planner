import * as pb from '../lib/playbooks/index';
import { buildVendorPlan } from '../lib/vendorPlan';
it('probe', () => {
  const NOW = new Date('2026-12-30T12:00:00');
  const out = [];
  const POURED = /bartender|champagne(?! and grass)|\b(beer|wine|wines|mimosa|liquor|whites|drinking|cocktails?|bubbly|last call|bar)\b(?! (vinegar|license))/i;
  for (const p of pb.ALL_PLAYBOOKS) {
    const d = (p.decisions || []).find((x) => x && x.drinksCall);
    const pick = d && d.options.map(String).find((o) => /^(no alcohol|dry\b|zero-proof|family-friendly \/ dry|mocktails \+ soft drinks only)/i.test(o));
    const e = { id: 'e', type: p.type, name: p.type, recordKind: 'host_event', guestCount: 40, guestCountSource: 'host', guestMode: 'count', date: '2027-06-12', startTime: '15:00', foodChoices: pick ? { [d.id]: pick } : {}, guests: [], vendors: [], tasks: [], venue: 'Home', venueKind: 'home', venueCity: 'Denver', venueState: 'CO' };
    const rows = [
      ...pb.playbookChecklist(e, NOW).map((t) => `step ${t.id.replace(/^pbt-e-/, '')} ${t.task}`),
      ...pb.effectiveRos(e).map((r) => `day ${r.id} ${r.segment}`),
      ...(pb.playbookFoodPlan(e)?.list || []).map((l) => `buy ${l.id} ${l.item} || ${l.note || ''}`),
      ...((pb.playbookCapacity(e) || {}).items || []).map((r) => `rent ${r.key} ${r.item}`),
      ...(buildVendorPlan(e)?.categories || []).map((c) => `hire ${c.category}`),
      ...(pb.playbookRisks(e)?.items || []).map((r) => `risk ${r.id} ${r.trigger} ${r.mitigation}`),
      ...(pb.playbookDayOfChecklist(e)?.items || pb.playbookDayOfChecklist(e) || []).map((d2) => `dayof ${d2.id || d2.key} ${d2.label} ${d2.detail || ''}`),
    ];
    const hit = pb.servesAlcohol(e);
    if (!pick) out.push(`## ${p.type}: NO DRY OPTION (serves=${hit}) ${d ? d.id : 'no call'}`);
    else { const h = rows.filter((r) => POURED.test(r)); out.push(`## ${p.type} [${pick}] serves=${hit}`, ...h.map((r) => '  ' + r.slice(0, 260))); }
  }
  process.stdout.write(out.join('\n') + '\n');
});
