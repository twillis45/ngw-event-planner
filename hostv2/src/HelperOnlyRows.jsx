// HELPING, NOT ON THE LIST (owner 12/19/2026: "I added a helper who is not a guest and the helper doesn't show up in Guests"; Option 1 with the dashed ring).
// A person who only helps (a name typed on a task, a dish, a supply) has no guest record, so they are never a guest row. They are listed here, at the end of the
// Guests list, so the host sees everyone she asked for something. They are NOT counted: not in the headcount, the reply keys, the invite or the seating, and
// the words say so on the row. WHO is here is helperResponsibility.helperOnlyPeople (the one helper reader, read-only); this file only draws it.
// The ring is dashed and holds the helping mark, never initials, and a decline is a solid ring with initials, so the two cannot be taken for each other.
import { useState } from 'react';
import { Glyph } from './glyphs';
import { helperOnlyPeople, helperWord } from '@app/lib/helperResponsibility';
import { helpingLine, helpingAria } from '@app/lib/guestHelping';

const matches = (p, q) => {
  const s = String(q || '').trim().toLowerCase();
  return !s || p.name.toLowerCase().includes(s) || p.roles.some((r) => String(r.label || '').toLowerCase().includes(s));
};

/** The people shown: everyone with a job and no guest record, narrowed by the Find box the same way the guests are (name, or a job). */
export const helperOnlyShown = (ev, find) => { try { return helperOnlyPeople(ev).filter((p) => matches(p, find)); } catch { return []; } };

export default function HelperOnlyRows({ ev, find = '' }) {
  const [openKey, setOpenKey] = useState(null);
  const people = helperOnlyShown(ev, find);
  if (!people.length) return null;
  return (
    <section className="neu-g-ho" data-helper-only aria-label="Helping, not on the list">
      <p className="neu-g-fine neu-g-ho-title" data-helper-only-title>Helping, not on the list</p>
      <div className="grp">
        {people.map((p) => {
          const on = openKey === p.key;
          return (
            <div key={p.key}>
              <button type="button" className="row guest ho" data-helper-only-row={p.key} aria-expanded={on} onClick={() => setOpenKey(on ? null : p.key)}
                aria-label={p.name + ', ' + helpingAria(p.roles) + ', not on your guest list, not counted'}>
                <i className="ho-tok" data-helper-only-token aria-hidden="true"><Glyph name="helping" size={18} /></i>
                <span className="nm"><span>{p.name}</span><small data-helping-line>{helpingLine(p.roles)}</small></span>
                <span className="val" data-not-counted>Not counted</span>
              </button>
              {on && (
                <div className="neu-g-help neu-g-ho-detail" data-helper-only-detail>
                  <p className="neu-g-fine">Helping with</p>
                  <ul>{p.roles.map((x) => <li key={x.itemType + ':' + x.itemId}><span>{x.label}</span><small>{helperWord(x.status)}</small></li>)}</ul>
                  <p className="neu-g-fine">Not on your guest list. Not counted.</p>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
