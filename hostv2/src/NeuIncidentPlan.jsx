// ─── THE DAY, "IF SOMETHING GOES WRONG" (behind ?neu=1; canvas TD9) ───
// The day-of incident plan as one plate: each line is a card with what to do and the authority it is quoted from
// ("Source · SFPD · event EAP"). The lines and their sources are incidentPlanFor's own (procedural only, never a
// diagnosis); nothing here writes copy. A source shows by its short name; the full org stays on its title.
import { resolveIncidentSource } from '@app/lib/knowledge/incidentContext';
import './neu-incident.css';

const short = (org) => {
  const lead = String(org || '').split(' — ')[0].replace(/\s*\([^)]*\)\s*/g, ' ').trim();
  if (lead.length <= 24) return lead;
  const caps = lead.split(/\s+/).filter((w) => /^[A-Z]/.test(w));
  return caps.map((w) => w[0]).join('');
};

export default function NeuIncidentPlan({ plan }) {
  if (!plan || !Array.isArray(plan.lines) || !plan.lines.length) return null;
  return (
    <section className="neu-ip" data-neu-incident aria-labelledby="neu-ip-h">
      <div className="neu-ip-head"><h3 id="neu-ip-h">If something goes wrong</h3><span className="neu-ip-tag">Sources kept</span></div>
      <ul className="neu-ip-list">
        {plan.lines.map((l) => {
          const srcs = (l.sources || []).map((id) => ({ id, s: resolveIncidentSource(id) })).filter((x) => x.s);
          return (
            <li key={l.key} className="neu-ip-card" data-ip-line={l.key}>
              <b>{l.label}</b>
              <p>{l.text}</p>
              {srcs.length ? <small data-ip-source>Source · {srcs.map((x, i) => <span key={x.id} title={x.s.org}>{i ? ' · ' : ''}{short(x.s.org)}</span>)}</small> : null}
            </li>
          );
        })}
      </ul>
      {plan.boundary ? <p className="neu-ip-bound">{plan.boundary}</p> : null}
    </section>
  );
}
