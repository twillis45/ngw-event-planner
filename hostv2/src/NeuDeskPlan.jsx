// ─── YOUR PLAN AT 1440x900 AND 1180x820: THE DETAIL PLATE (?neu=1; canvas YP1-D "master and detail, Money open", YP1-IL; owner 12/12/2026) ───
// The keys are the master list; this is the detail of the OPEN section, on the right, so a tap on a key shows the section and does not
// navigate away. It owns no fact and no write: every label, figure and step is handed in from the shell's own readers (planRibbon,
// partPathFor, moneyFigures), and every tap is one of the shell's own doors. One lit key (the one .neu-af-cta on the screen) opens the
// section's full page. Every mark is a Glyph (inside NeuStartToFinish).
import { NeuStartToFinish } from './NeuVpParts.jsx';
import { Glyph } from './glyphs.jsx';

/**
 * @param {string} openK      the open key, as the shell names it (a section's k, or 'part:<id>' for a part that is its own row)
 * @param {string} title      the section's name
 * @param {string} [kicker]   the section's state in words ("Needs you", "Open", "Done"), when it has one
 * @param {string} [lede]     one line from the section's own state (its next open step), or its note
 * @param {Array}  [steps]    the section's Start to finish, from partPathFor (null when it has none)
 * @param {string} keyLabel   the lit key's accessible name ("Open Your money"); the key itself says "Open"
 * @param {Function} onKey    opens the section's full page
 * @param {*} [children]      a section with a picture of its own (Money's well, the Calendar's rail) draws it here
 */
export default function NeuDeskPlate({ openK, title, kicker, lede, steps, keyLabel, onKey, children }) {
  const list = (steps || []).filter(Boolean);
  return (
    <aside className="neu-dp-plate" data-dp-plate data-dp-open={openK} aria-label={title + ', detail'}>
      <header className="neu-dp-head">
        <div className="neu-dp-id">
          {kicker ? <p className="neu-dp-kick" data-dp-kicker>{kicker}</p> : null}
          <h2 className="neu-dp-title" data-dp-title>{title}</h2>
          {lede ? <p className="neu-dp-lede" data-dp-lede>{lede}</p> : null}
        </div>
        <button type="button" className="neu-af-cta neu-dp-key" data-dp-key aria-label={keyLabel} onClick={onKey}><i className="neu-light is-now" aria-hidden="true" />Open<Glyph name="chevron" size={12} /></button>
      </header>
      <div className="neu-dp-body">
        {children}
        {!children && list.length ? <NeuStartToFinish steps={list} tap={{}} heading={title + ', start to finish'} /> : null}
        {!children && !list.length ? <p className="neu-dp-plain" data-dp-plain>Nothing to track here yet. Open it to see everything in it.</p> : null}
      </div>
    </aside>
  );
}
