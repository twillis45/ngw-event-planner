// ─── NO KITCHEN (canvas F8, ?neu=1) ──────────────────────────────────────
// No kitchen means no shopping list, and the page says so plainly, then offers the two things the day needs:
// food people bring ready to eat (Bringing) and a caterer (Vendors). The withholding itself is unchanged (noKitchen).
// A stay that serves the meals (all-inclusive, a cruise) gets no doors: its words and doors come from stayTypes.noKitchenWords(event).card.
import { Glyph } from './glyphs.jsx';

export default function NeuNoKitchen({ card, onBring, onCaterer }) {
  return (
    <section className="neu-nokitchen" data-no-kitchen>
      <h2 className="nk-title">{card.title}</h2>
      <p className="nk-line">{card.line}</p>
      {card.doors && <div className="nk-doors">
        <button type="button" className="nk-door" data-nk-door="bring" onClick={onBring}>
          <span className="nk-dt">Who brings what<small>Ready-to-eat dishes from guests</small></span><Glyph name="chevron" size={12} />
        </button>
        <button type="button" className="nk-door" data-nk-door="caterer" onClick={onCaterer}>
          <span className="nk-dt">Hire a caterer<small>People you’re hiring</small></span><Glyph name="chevron" size={12} />
        </button>
      </div>}
    </section>
  );
}
