// ─── YOUR PLAN AT 1440x900 AND 1180x820: THE DETAIL PLATE (?neu=1; canvas YP1-D "master and detail, Money open", YP1-IL; owner 12/12/2026) ───
// The keys are the master list; this is the detail of the OPEN section, on the right, so a tap on a key shows the section and does not
// navigate away. It owns no fact and no write: every label, figure and step is handed in from the shell's own readers (planRibbon,
// partPathFor, moneyFigures), and every tap is one of the shell's own doors. One lit key (the one .neu-af-cta on the screen) opens the
// section's full page. Every mark is a Glyph (inside NeuStartToFinish).
import { useEffect } from 'react';
import { NeuStartToFinish } from './NeuVpParts.jsx';
import { Glyph } from './glyphs.jsx';

// TAB FOLLOWS THE DRAWING (round four, owner 12/12/2026). The keys are laid out by CSS (a status-less key is ordered last), and this plate sits
// in its own column after the list, so the DOM order was not the order the eye reads: the Open key came after every key, Calendar before
// Calls to make, and Tab past the last control fell to BODY. While the plate is up, Tab and Shift+Tab inside the board walk its controls row
// by row as drawn, with the plate's controls right after the selected key; past the last control Tab goes back to the page's first.
const TABBABLE = 'button:not([disabled]), a[href], input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])';
const shown = (e) => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden' && e.tabIndex >= 0 && !e.closest('[inert], [hidden]');
function boardOrder(board, plate) {
  const own = [...plate.querySelectorAll(TABBABLE)].filter(shown);
  const rest = [...board.querySelectorAll(TABBABLE)].filter((e) => shown(e) && !plate.contains(e))
    .map((e) => ({ e, r: e.getBoundingClientRect() })).sort((a, b) => (Math.round(a.r.top) - Math.round(b.r.top)) || (a.r.left - b.r.left)).map((x) => x.e);
  const at = rest.findIndex((e) => e.hasAttribute('data-yp-open'));
  return at < 0 ? rest.concat(own) : rest.slice(0, at + 1).concat(own, rest.slice(at + 1));
}
function useDrawnTabOrder() {
  useEffect(() => {
    const onKey = (ev) => {
      if (ev.key !== 'Tab' || ev.altKey || ev.ctrlKey || ev.metaKey) return;
      const plate = document.querySelector('[data-dp-plate]'), board = plate && plate.closest('.board');
      if (!board) return;
      const a = document.activeElement, list = boardOrder(board, plate), i = list.indexOf(a);
      if (i < 0) return;
      const next = list[i + (ev.shiftKey ? -1 : 1)];
      if (next) { ev.preventDefault(); next.focus(); return; }
      if (ev.shiftKey) return;
      // past the board's last control: the page's first, never BODY
      const all = [...document.querySelectorAll(TABBABLE)].filter(shown);
      const after = all.filter((e) => !board.contains(e) && (a.compareDocumentPosition(e) & Node.DOCUMENT_POSITION_FOLLOWING));
      ev.preventDefault(); (after[0] || all[0]).focus();
    };
    document.addEventListener('keydown', onKey, true);
    return () => document.removeEventListener('keydown', onKey, true);
  }, []);
}

/**
 * @param {string} openK      the open key, as the shell names it (a section's k, or 'part:<id>' for a part that is its own row)
 * @param {string} title      the section's name
 * @param {string} [kicker]   the section's state in words ("Needs you", "Open", "Done"), when it has one
 * @param {string} [lede]     one line from the section's own state (its next open step), or its note
 * @param {Array}  [steps]    the section's Start to finish, from partPathFor (null when it has none)
 * @param {{title:string, rows:Array}} [sections]  a door with no step path lists its page's real sections instead (src/plateSections.js): plain rows, no done marks
 * @param {string} keyLabel   the open key's accessible name ("Open Your money"); the key itself says "Open"
 * @param {string} [litLabel] the section's next work, from its own path (lib/partPath: the part's act for its lit step, "Make the 3 menu calls").
 *                            With it the key is THE lit key and says the work; without it (nothing open here) the key is a raised "Open", never lit
 * @param {Function} onKey    opens the section's full page
 * @param {Function} [onLit]  what the lit key does when its words name an act of their own ("Shop the list"); else onKey
 * @param {*} [children]      a section with a picture of its own (Money's well, the Calendar's rail) draws it here
 */
export default function NeuDeskPlate({ openK, title, kicker, lede, steps, sections, keyLabel, litLabel, onKey, onLit = onKey, children }) {
  useDrawnTabOrder();
  const list = (steps || []).filter(Boolean);
  // EVERY ROW IS A DOOR (should-click audit, 12/15/2026): a row that counts something ("0 of 8", "6 left", "1 owed") opens the section it counts, through the
  // same onKey the plate's key runs (the lit key may run its own act, onLit). Before this the rows were plain text with a chevron-less look: the plate named things it would not open.
  const door = (rows) => Object.fromEntries((rows || []).filter(Boolean).map((r) => [r.k, onKey]));
  return (
    <aside className="neu-dp-plate" data-dp-plate data-dp-open={openK} aria-label={title + ', detail'}>
      <header className="neu-dp-head">
        <div className="neu-dp-id">
          {kicker ? <p className="neu-dp-kick" data-dp-kicker>{kicker}</p> : null}
          <h2 className="neu-dp-title" data-dp-title>{title}</h2>
          {lede ? <p className="neu-dp-lede" data-dp-lede>{lede}</p> : null}
        </div>
        {litLabel
          ? <button type="button" className="neu-af-cta neu-dp-key" data-dp-key data-dp-lit aria-label={litLabel + ', ' + title} onClick={onLit}><i className="neu-light is-now" aria-hidden="true" />{litLabel}<Glyph name="chevron" size={12} /></button>
          : <button type="button" className="neu-af-key neu-dp-key" data-dp-key aria-label={keyLabel} onClick={onKey}>Open<Glyph name="chevron" size={12} /></button>}
      </header>
      <div className="neu-dp-body">
        {children}
        {!children && list.length ? <NeuStartToFinish steps={list} tap={door(list)} heading={title + ', start to finish'} /> : null}
        {!children && !list.length && sections && sections.rows.length ? <NeuStartToFinish steps={sections.rows} tap={door(sections.rows)} title={sections.title} heading={title + ', ' + sections.title.toLowerCase()} /> : null}
        {!children && !list.length && !(sections && sections.rows.length) && !lede ? <p className="neu-dp-plain" data-dp-plain>Nothing to track here yet. Open it to see everything in it.</p> : null}
      </div>
    </aside>
  );
}
