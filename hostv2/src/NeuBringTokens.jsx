// ─── WHO BRINGS WHAT, AS TOKENS (canvas W6, ?neu=1, phone) ──────────────────────────
// At the bring step each dish is a token: raised with the bringer's initials when someone is bringing it, sunken
// with a ring when no one is. A tap opens Bringing, where the name is set (the one editor, unchanged).
import { Glyph } from './glyphs.jsx';
import { initials } from './NeuVpParts.jsx';

export default function NeuBringTokens({ rows, onOpen }) {
  if (!rows || !rows.length) return null;
  return (
    <div className="nb-list" data-bring-tokens>
      {rows.map((r) => (
        <button key={r.id} type="button" className="nb-row" data-bring={r.id} onClick={onOpen}>
          <span className={'nb-tok' + (r.broughtBy ? '' : ' is-open')} aria-hidden="true">{r.broughtBy ? initials(r.broughtBy) : <Glyph name="ring" size={12} />}</span>
          <span className="nb-name">{r.item}<small>{r.broughtBy || 'Not named yet'}</small></span>
        </button>
      ))}
    </div>
  );
}
