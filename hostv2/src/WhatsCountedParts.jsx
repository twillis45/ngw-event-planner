import { Glyph } from './glyphs.jsx';
import { planPartsPanelCopy, partStateWord, partCue, PART_GLYPH, PLAN_PANEL_COPY } from '@app/lib/planProgress';

/**
 * WHAT'S COUNTED, THE PARTS (owner 12/17/2026, "combo of A and B").
 * The headline and the line under it, then the OPEN parts first as rows (glyph, name, a light with its
 * word, the ledger's own reason, the fix as the tappable cue), then the SET parts as raised keys.
 * Every word comes from planProgress (planPartsPanelCopy); a part is named by `nameOf`, never by its ask.
 *   progress  planPartsProgress(phaseCues)        lights  planLights(...).lights, [{ id, light }]
 *   canOpen   (part) => bool                      onOpen  (part) => void
 */
export default function WhatsCountedParts({ progress, lights, nameOf, canOpen, onOpen }) {
  const lightOf = (id) => ((lights || []).find((l) => l.id === id) || {}).light;
  const lateIds = (lights || []).filter((l) => l.light === 'late').map((l) => l.id);
  const copy = planPartsPanelCopy(progress, { nameOf, lateIds });
  if (!copy) return null;
  const byId = (id) => progress.parts.find((p) => p.id === id);
  const open = copy.openIds.map(byId);
  const set = copy.setIds.map(byId);
  const glyph = (id) => PART_GLYPH[id] || 'dot';
  return (
    <div className="neu-wc-parts" data-wc-parts>
      <h2 className="neu-wc-h" data-wc-head>{copy.head}</h2>
      {copy.sub && <p className="neu-wc-sub">{copy.sub}</p>}
      {open.length > 0 && (
        <div className="neu-wc-rows">
          {open.map((p) => {
            const light = lightOf(p.id) || 'open';
            const go = canOpen(p);
            const cue = partCue(p.cueLabel);
            const Tag = go ? 'button' : 'div';
            return (
              <Tag key={p.id} {...(go ? { type: 'button', onClick: () => onOpen(p) } : {})}
                className="neu-key neu-wc-row" data-plan-part={p.id} data-l={light}>
                <span className="neu-wc-mark"><Glyph name={glyph(p.id)} size={20} /></span>
                <span className="neu-wc-m">
                  <span className="neu-wc-n">{nameOf(p.id)} <span className={'neu-light is-' + light} aria-hidden="true" /><em>{partStateWord(light, copy.word)}</em></span>
                  {p.why && <span className="neu-wc-w">{p.why}</span>}
                  {cue && go && <span className="neu-wc-a">{cue}</span>}
                </span>
                {go ? <Glyph name="chevron" size={14} className="neu-wc-chev" /> : null}
              </Tag>
            );
          })}
        </div>
      )}
      {set.length > 0 && (
        <>
          <p className="neu-wc-lab">{copy.word === 'handled' ? PLAN_PANEL_COPY.handledLabel : PLAN_PANEL_COPY.setLabel}</p>
          <div className="neu-wc-keys">
            {set.map((p) => {
              const go = canOpen(p);
              const Tag = go ? 'button' : 'div';
              return (
                <Tag key={p.id} {...(go ? { type: 'button', onClick: () => onOpen(p) } : {})}
                  className="neu-key is-pressed neu-wc-k" data-plan-part={p.id} data-l="done">
                  <span className="neu-light is-done" aria-hidden="true" />
                  <Glyph name={glyph(p.id)} size={24} className="neu-wc-k-i" />
                  <span className="neu-wc-k-n">{nameOf(p.id)}</span>
                  <span className="neu-wc-k-s">{partStateWord('done', copy.word)}</span>
                </Tag>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}

/**
 * "Counted on their own": the checklist, the calls and the people, each its own 44px row, the words the panel
 * printed before. rows: [{ key, glyph, name, value, onOpen? }] (no onOpen: a plain row, no chevron).
 */
export function WhatsCountedOwn({ rows }) {
  if (!rows.length) return null;
  return (
    <div className="neu-wc-own" data-wc-own>
      <p className="neu-wc-lab">{PLAN_PANEL_COPY.ownLabel}</p>
      {rows.map((r) => {
        const Tag = r.onOpen ? 'button' : 'div';
        return (
          <Tag key={r.key} {...(r.onOpen ? { type: 'button', onClick: r.onOpen } : {})} className="neu-key neu-wc-own-row" data-wc-own-row={r.key}>
            <Glyph name={r.glyph} size={16} className="neu-wc-own-i" />
            <span className="neu-wc-own-n">{r.name}</span>
            <span className="neu-wc-own-v">{r.value}</span>
            {r.onOpen ? <Glyph name="chevron" size={14} className="neu-wc-chev" /> : null}
          </Tag>
        );
      })}
    </div>
  );
}
