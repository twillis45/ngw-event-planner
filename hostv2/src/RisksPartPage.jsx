// ─── WAVE 2 GROUP C2: WHAT COULD GO WRONG AS A PART PAGE (?parts=new) ────────
// Spec §5 C2 (frozen 11/30/2026); owner approved the renders 12/1/2026
// ("approve risks"). The hybrid shape: "Worth a plan · N open" (N is the old
// sheet's riskCount, the one count), the old sheet's sentence, the lead risk,
// then every risk as a row: its name, with its tier under it (owner, 12/1/2026,
// on the 1024 render: nothing beside the name squeezes it). Start to finish
// folds to one row; its steps are the tiers, in the sheet's order.
//
// Each risk's own acts stay the old sheet's (Plan for this ›, Add it to my
// checklist, I've covered this), one tap down: a row opens that risk there; from
// 1024 beside the sidebar the lead risk docks beside the list (the lead item).
// The bottom button is the lead risk's own constructive act.
import { useEffect } from 'react';
import PartPage, { PartRows } from '@app/guestsKit/PartPage.jsx';
import { partPath } from '@app/lib/partPath';
import { neuIsOn } from './DoneCard.jsx';
import { NeuBxRisks, useBxWide } from './NeuBxB.jsx';
import { normalizeRiskSeverity, riskSeverityLabel } from '@app/lib/riskSeverity';

export const RISKS_TITLE = 'What could go wrong';

// The sheet's groups, folded to the path's three steps: Safety, Worth planning
// now, and the quiet two ("Keep an eye on it", "Minor") as one.
const TIER = { critical: 0, high: 1, medium: 2, low: 2 };

/** The path: one step per tier; the lit one is the first with risks open. */
export function risksPart(rows, lead) {
  const by = (n) => rows.filter((r) => TIER[r.sev] === n).length;
  const open = (n) => (by(n) ? by(n) + ' open' : 'None');
  return {
    key: 'risks',
    questions: [],
    steps: [
      { k: 'safety', label: 'Safety', when: () => by(0) > 0, value: () => open(0), done: () => by(0) === 0 },
      { k: 'now', label: 'Worth planning now', value: () => open(1), done: () => by(1) === 0 },
      { k: 'rest', label: 'Keep an eye on it', value: () => open(2), done: () => by(2) === 0 },
    ],
    action: () => (lead ? { kind: 'act', label: lead.route ? 'Plan for this' : 'Add it to my checklist' } : null),
  };
}

// The page's rows, its lead and its path, in one place: the page and the
// shell's sidebar status (partPathFor) read the same model.
export function risksModel(risks) {
  // Each row's tier from the one severity table (lib/riskSeverity), as the sheet reads it.
  const rows = ((risks && risks.rows) || [])
    .map((x) => ({ ...x, sev: normalizeRiskSeverity(x.r && x.r.severity), tierLabel: x.tierLabel || riskSeverityLabel(x.r && x.r.severity) }))
    .sort((p, q) => TIER[p.sev] - TIER[q.sev]);
  const lead = rows[0] || null;
  return { rows, lead, path: partPath(risksPart(rows, lead), {}) };
}

export default function RisksPartPage({ risks, a, common, auto = false, split = false }) {
  const { rows, lead, path } = risksModel(risks);
  const bx = useBxWide();
  const leadId = lead ? lead.focusKey : null;
  // From 1024 beside the sidebar the lead risk opens beside the list.
  useEffect(() => { if (auto && !bx && leadId != null) a.openRisk(leadId, { lead: true }); }, [auto, leadId]); // eslint-disable-line react-hooks/exhaustive-deps
  const neu = neuIsOn();
  // TWO PANES (?neu=1, 1100 and wider; canvas BX-risks): the lead risk and the rest beside the tiers.
  if (bx) return <NeuBxRisks rows={rows} a={a} />;
  const first = (n) => rows.find((r) => TIER[r.sev] === n);
  const tap = Object.fromEntries([['safety', 0], ['now', 1], ['rest', 2]].map(([k, n]) => [k, first(n) ? () => a.openRisk(first(n).focusKey) : a.risksAll]));
  // On one column the lead risk is a card above the rows; beside the list it is the card.
  const card = lead && !split ? (
    <div className="gk-card" data-lead-risk={lead.focusKey}>
      <p className="lbl">{lead.tierLabel}</p>
      <h3 className="gk-q sec">{lead.title}</h3>
      {lead.mitigation && <p className="fine">{lead.mitigation}</p>}
      {lead.why && <p className="fine" data-risk-why>{lead.why}</p>}
      {/* canvas RK1 / RK2: the card carries its own constructive act beside "I've covered this" */}
      {neu && (lead.route ? a.planRisk : a.addRisk) ? <button type="button" className="neu-key neu-rk-act" data-rk-act onClick={() => (lead.route ? a.planRisk(lead) : a.addRisk(lead))}>{lead.route ? 'Plan for this' : 'Add to checklist'}</button> : null}
      {lead.id && <button className={neu ? 'neu-key neu-rk-covered' : 'link'} onClick={() => a.coverRisk(lead.id)}>I’ve covered this</button>}
    </div>
  ) : null;
  const listed = split ? rows : rows.slice(1);
  // THE DEPTH LOOK (?neu=1; canvas RK1-RK2): height is the tier. Safety stands highest with the amber light, worth
  // planning now stands up with it, the quiet two sit low with an empty ring; the tier is said at the row's right.
  const neuRows = (
    <div className="neu-rk-list" data-neu-risks>
      {listed.map((r) => (
        <button key={'risk-' + r.key} type="button" className={'neu-rk-row is-' + r.sev} data-row={'risk-' + r.key} data-tier={r.sev} onClick={() => a.openRisk(r.focusKey)}>
          <i className={'neu-light ' + (r.sev === 'critical' || r.sev === 'high' ? 'is-needs' : 'is-open')} aria-hidden="true" />
          <span className="neu-rk-t">{r.title}</span>
          <span className="neu-rk-tier">{r.tierLabel}</span>
        </button>
      ))}
    </div>
  );
  const after = (<>
    {card}
    {listed.length > 0 && <>
      <h2 className="psh">{split ? 'All of them' : 'Also worth a plan'}</h2>
      {neu ? neuRows : <PartRows data="risks" rows={listed.map((r) => ({ key: 'risk-' + r.key, label: r.title, sub: r.tierLabel, go: () => a.openRisk(r.focusKey) }))} />}
    </>}
  </>);
  return (
    <PartPage {...common} part="risks" sub="" question={null}
      hero={{ label: 'Worth a plan', figure: rows.length ? rows.length + ' open' : 'All quiet' }}
      // The old sheet's own sentence under the count.
      guide={rows.length ? 'None of these are happening; they’re worth a plan. Clear any you’ve covered.' : 'Everything flagged has a plan or got dismissed.'}
      heading="What could go wrong, start to finish" path={path} tap={tap}
      go={{ act: lead ? (lead.route ? () => a.planRisk(lead) : () => a.addRisk(lead)) : null }}
      after={after} moreTitle={RISKS_TITLE}
      more={[[{ key: 'all', label: 'Every risk on one page', go: a.risksAll }]]} />
  );
}
