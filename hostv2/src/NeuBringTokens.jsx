// ─── WHO BRINGS WHAT, AS TOKENS (canvas W6, ?neu=1, phone) ──────────────────────────
// Inside the Next-step plate each dish is a token: raised with the bringer's initials when someone is bringing it,
// sunken with a ring when no one is. Five show; a tap opens Bringing at that dish, where the name is set (the one editor, unchanged).
import { Glyph } from './glyphs.jsx';
import { initials } from './NeuVpParts.jsx';

export default function NeuBringTokens({ rows, onOpen }) {
  if (!rows || !rows.length) return null;
  const shown = rows.slice(0, 5);
  return (
    <div className="nb-list" data-bring-tokens>
      {shown.map((r) => (
        <button key={r.id} type="button" className="nb-row" data-bring={r.id} onClick={() => onOpen(r.id)}>
          <span className={'nb-tok' + (r.broughtBy ? '' : ' is-open')} aria-hidden="true"><Glyph name="ring" size={14} />{r.broughtBy ? <b className="nb-who">{initials(r.broughtBy)}</b> : null}</span>
          <span className="nb-name">{r.short || r.item}{r.broughtBy ? <small>{r.broughtBy}</small> : null}</span>
        </button>
      ))}
      {rows.length > shown.length ? <span className="nb-more">and {rows.length - shown.length} more</span> : null}
    </div>
  );
}
