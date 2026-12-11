// ─── ON THE BOOKS IS NOT A DEAD END (owner screenshot 12/9/2026 10:56 PM: "Dead end") ──
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const SRC = fs.readFileSync(path.join(__dirname, '..', 'src', 'LodgingCockpit.jsx'), 'utf8');

describe('a booked stay hands back to the plan, and its name reads on the photo', () => {
  it('ends with one key back to the rest of the plan, the same move as the back link', () => {
    expect(SRC).toContain('<Body stage={stage} event={event} intel={intel} patch={patch} focus={focus} onDone={goBackToPlan} />');
    expect(SRC).toContain('<button className="cta" data-lodging-done onClick={onDone}>Back to the rest of the plan</button>');
    expect(SRC).not.toContain('Everyone has somewhere to sleep');   // never claimed: Who’s booked says who still needs a room
  });
  it('a trip goes on to getting here: the stay is half a destination', () => {
    expect(SRC).toContain('data-lodging-next-air onClick={goToGettingHere}>Next: getting here</button>');
    expect(SRC).toContain("u.searchParams.set('open', 'air');");
    expect(fs.readFileSync(path.join(__dirname, '..', 'src', 'HostShellV2.jsx'), 'utf8')).toContain("kind !== 'trim' && kind !== 'air') return null;");
  });
  it('words on a photo take the on-photo ink in both themes', () => {
    expect(SRC).toContain('.lc-card-overlay .lc-card-name,.lc-card-overlay .lc-card-price{color:var(--on-photo);}');
  });
});
