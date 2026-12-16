// SiblingNav — Previous / "3 of 12" / Next for one opened item (rules: nextThrough.js; hook: useSiblingNav.js).
// Raised keys, 44px: raised means tappable, and neither is the lit key, which stays the screen's one action.
// Nothing renders for one item or none. The live line (visually hidden) says the new item when it changes.
import { Glyph } from './glyphs';
import './neu-sibnav.css';

export default function SiblingNav({ nav, className = '' }) {
  if (!nav || !nav.showControls) return null;
  return (
    <span className={('sib-nav ' + className).trim()} role="group" aria-label={'Move between ' + nav.noun + 's'} data-sib-nav>
      <button type="button" className="sib-k" data-sib-prev aria-label={nav.prevLabel} disabled={!nav.hasPrev} onClick={nav.goPrev}><Glyph name="chevron" back /></button>
      <span className="sib-pos" data-sib-pos aria-hidden="true">{nav.pos}</span>
      <button type="button" className="sib-k" data-sib-next aria-label={nav.nextLabel} disabled={!nav.hasNext} onClick={nav.goNext}><Glyph name="chevron" /></button>
      <span className="sib-live" role="status" aria-live="polite" data-sib-live>{nav.said}</span>
    </span>
  );
}
