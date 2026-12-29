// ─── A LONG PICK-SEVERAL LIST, FOLDED TO ONE ROW (owner 12/16/2026 03:04: "wasted space with all of the options listed this way") ───
// Most people pick none of the eight allergies or the eight diets, so the common case paid for sixteen raised keys, twice. The
// recipe (docs/audits/2026-12-16_COMPACT_OPTIONS.md): a group of more than six options is ONE row, "Allergies: None" or
// "Allergies: Nut, Shellfish", with one key, Add (nothing yet) or Change (something there), that opens the list in place; the
// list draws every option once and an option is a toggle (aria-pressed). Six or fewer stay as keys, inline, as before.
// The options themselves stay where they are defined (lib/travelers, lib/dietOptions); this file only draws what it is handed.
// Keyboard: the key is a disclosure (aria-expanded), Escape inside the list closes it and puts focus back on the key.
import { useId, useRef, useState } from 'react';
import { focusKeepScroll } from './focusKeepScroll.js';
import './neu-compact-options.css';

export default function CompactOptions({ group, label, who, options, value, onToggle, note, summarize = (o) => o, warn }) {
  const [open, setOpen] = useState(false);
  const key = useRef(null);
  const listId = useId();
  const picked = options.filter((o) => value.includes(o));
  const name = who ? label + ', ' + who : label;
  const verb = open ? 'Done' : picked.length ? 'Change' : 'Add';
  return (
    <div className="co" data-option-group={group} data-open={open ? '' : undefined}
      onKeyDown={(e) => { if (open && e.key === 'Escape') { e.stopPropagation(); setOpen(false); focusKeepScroll(key.current); } }}>
      <div className="co-row">
        <span className="co-sum">
          <span className="co-l" data-warn={warn ? '' : undefined}>{label}:</span>{' '}
          <span className="co-v" data-none={picked.length ? undefined : ''}>{picked.length ? picked.map(summarize).join(', ') : 'None'}</span>
        </span>
        <button ref={key} type="button" className="neu-key co-key" aria-expanded={open} aria-controls={listId}
          aria-label={verb + ' ' + name.toLowerCase()} onClick={() => setOpen(!open)}>{verb}</button>
      </div>
      {open && (
        <div id={listId} className="co-list">
          {note && <p className="co-note">{note}</p>}
          <div className="co-chips" role="group" aria-label={name}>
            {options.map((o) => (
              <button key={o} type="button" className="co-chip" data-pick-many="" data-on={value.includes(o) ? '' : undefined} aria-pressed={value.includes(o)}
                onClick={() => onToggle(o)}>{o}</button>))}
          </div>
        </div>)}
    </div>
  );
}
