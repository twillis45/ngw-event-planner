// ─── SEARCH (⌘K) IN THE FRAME (Wave 1 leftovers; owner, 12/1/2026) ──────────
// The quick-switcher (build-map #9) as a sheet: the grabber on a phone, the
// title "Search" at 28/800 and Done, the field Your plan uses, and the results
// under two headings, places in this plan first, then plans (owner: "go with
// recommendations"; until 12/1 sixteen plan rows came before the first place).
// So Enter on an empty field opens a place. ↑ ↓ move a highlight and Enter
// opens it; the hint for them shows only where there is a keyboard and a
// pointer. A phone gets a sheet from the bottom it can swipe down; from 700
// wide a centered 640 panel. ⌘K, / and Esc stay HostShellV2's (they work
// while this is closed). Approved renders:
// https://claude.ai/artifact/JzxnFWZS9CzmmTnh1VdAZS.
import { useEffect, useRef, useState } from 'react';
import useSwipeToClose from '@app/guestsKit/useSwipeToClose';
import { sectionIcon } from './sectionIcons';
import { searchResults, stepIndex } from './shellLists.js';
import './shellLists.css';
import { Glyph } from './glyphs';

export default function SearchPalette({ plans, places, q, setQ, inputRef, onClose }) {
  const { all, places: shownPlaces, plans: shownPlans } = searchResults({ plans, places, q });
  const [active, setActive] = useState(0);
  // Typing starts the highlight again on the first match.
  useEffect(() => { setActive(0); }, [q]);
  const at = Math.min(active, Math.max(all.length - 1, 0));
  useEffect(() => {
    try { document.getElementById('pal-opt-' + at)?.scrollIntoView({ block: 'nearest' }); } catch { /* not mounted */ }
  }, [at]);
  const swipe = useSwipeToClose(onClose, '.palette-grab, .palette-head');
  // FOCUS GOES BACK TO WHAT OPENED IT (live audit W7, 12/3/2026: Escape or Done
  // left focus on <body>, and the next Tab started from the top). The field
  // takes focus as Search opens; the element it came from is the opener. As
  // Search closes, focus returns there, unless where it went already took it
  // (a result that opens a sheet focuses that sheet).
  const openerRef = useRef(null);
  const onFocusIn = (e) => {
    const from = e.relatedTarget;
    if (!openerRef.current && from && !e.currentTarget.contains(from)) openerRef.current = from;
  };
  useEffect(() => () => {
    const o = openerRef.current;
    const a = document.activeElement;
    if (o && o.isConnected && (!a || a === document.body)) { try { o.focus({ preventScroll: true }); } catch { /* gone */ } }
  }, []);
  const onKeyDown = (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); setActive(stepIndex(at, all.length, e.key)); return; }
    if (e.key === 'Enter' && all[at]) { e.preventDefault(); all[at].run(); }
  };
  let i = -1;
  const row = (it) => {
    i += 1;
    const n = i;
    return (
      <button key={it.kind + '-' + (it.id || it.label) + n} id={'pal-opt-' + n} type="button" role="option" aria-selected={n === at}
        className={'palette-row sl-row' + (n === at ? ' is-on' : '')} onClick={it.run} onMouseMove={() => { if (n !== at) setActive(n); }}>
        <span className="palette-main">
          <span className="palette-label">{it.label}</span>
          {it.sub ? <span className="palette-sub">{it.sub}</span> : null}
        </span>
        <Glyph name="chevron" size={12} className="chev" />
      </button>
    );
  };
  const group = (key, title, items) => (items.length ? (
    <div className="palette-g" data-palette-group={key} role="group" aria-labelledby={'pal-g-' + key}>
      <h3 className="palette-group" id={'pal-g-' + key}>{title}</h3>
      <div className="sl-panel">{items.map(row)}</div>
    </div>
  ) : null);
  return (
    <div className="palette-scrim" onMouseDown={onClose}>
      <div className="palette" role="dialog" aria-modal="true" aria-labelledby="palette-title" onMouseDown={(e) => e.stopPropagation()} onFocus={onFocusIn} {...swipe}>
        <div className="palette-grab" aria-hidden="true" />
        <div className="palette-head">
          <strong id="palette-title" role="heading" aria-level={2}>Search</strong>
          <button type="button" className="palette-done" onClick={onClose}>Done</button>
        </div>
        <label className="palette-field">
          {sectionIcon('search')}
          <input ref={inputRef} autoFocus className="palette-input" placeholder="Find a part of your plan, or a plan" value={q}
            onChange={(e) => setQ(e.target.value)} onKeyDown={onKeyDown}
            role="combobox" aria-expanded="true" aria-controls="palette-list" aria-autocomplete="list"
            aria-activedescendant={all.length ? 'pal-opt-' + at : undefined} aria-label="Search places and plans" />
        </label>
        <div className="palette-list" id="palette-list" role="listbox" aria-label="Results">
          {all.length === 0
            ? <div className="palette-empty">Nothing matches “{q}”.</div>
            : <>{group('places', 'Places in this plan', shownPlaces)}{group('plans', 'Plans', shownPlans)}</>}
        </div>
        <div className="palette-hint">
          <span className="ph-touch">Tap a result to go there</span>
          <span className="ph-keys">↑ ↓ to move · Enter to open · Esc to close</span>
        </div>
      </div>
    </div>
  );
}
