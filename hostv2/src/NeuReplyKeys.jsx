// ─── THE REPLY KEYS (?neu=1 Guests; owner 12/17/2026: the count tiles are the filter) ───
// One key per reply, used by both places that show the counts: the four tiles beside the ring on a wide screen (NeuGuestsPair) and the
// one-row strip under the count at 390 (NeuGuests). From 8 names (lib/guestReplyFilter replyFilterApplies) a tile is a key that shows
// only those guests, pressed in while it is on (the one selected recipe); tap it again, or "Show everyone", to clear. Under 8 the tiles stay the
// pair's readouts and the strip is not drawn. The filter, the floor and the line are lib/guestReplyFilter's; nothing here counts.
import { replyFilterLine } from '@app/lib/guestReplyFilter';
import HelpingMark from './HelpingMark.jsx';

/** The tiles in reading order: key, the short word on the tile, the full words for a screen reader, the status light, and the word the wide keys print (the tablet pair has the room for it). */
export const REPLY_TILES = [
  ['yes', 'Coming', 'Coming', 'is-done', 'Coming'],
  ['maybe', 'Maybe', 'Maybe', 'is-needs', 'Maybe'],
  ['pending', 'No reply', 'No reply yet', 'is-now', 'No reply'],
  ['no', 'Can’t', 'Can’t make it', 'is-open', 'Can’t make it'],
];

/** One tile as a key. `n` is people (guestTally), so the line over the list says names too. */
export function ReplyKey({ k, n, label, text, full, light, on, onTap, className }) {
  return (
    <button type="button" className={className + (on ? ' is-on' : '')} data-stat={label} data-reply-key={k} aria-pressed={!!on}
      aria-label={full + ', ' + n + (on ? ', showing only these' : ', show only these')} onClick={onTap}>
      <span className="neu-gp-statn"><i className={'neu-light ' + light} aria-hidden="true" /><b>{n}</b></span>
      <span className="neu-gp-statl neu-rk-l">{text || label}</span>
    </button>
  );
}

/** The strip at 390: the four keys in one row. Maybe is left out while nobody has said it (and it is not the key in force). */
export function ReplyStrip({ counts, active, onPick }) {
  return (
    <div className="neu-rk-strip" role="group" aria-label="Show guests by reply" data-reply-strip>
      {REPLY_TILES.filter(([k]) => k !== 'maybe' || counts.maybe > 0 || active === 'maybe').map(([k, label, full, light]) => (
        <ReplyKey key={k} k={k} n={counts[k]} label={label} full={full} light={light} on={active === k} className="neu-gp-stat neu-rk" onTap={() => onPick(active === k ? null : k)} />
      ))}
    </div>
  );
}

/** The line over a filtered list: what is shown, in host words, with the way back. */
export function ReplyLine({ guests, active, onClear }) {
  if (!active) return null;
  return (
    <p className="neu-g-fine neu-rf-line" data-reply-line role="status">
      <span>{replyFilterLine(guests, active)}</span>
      <button type="button" className="neu-g-link" onClick={onClear}>Show everyone</button>
    </p>
  );
}

/** The Helping key under Find (Option 1, 12/19/2026): the same mark as the tokens, the number of guests with a job, pressed in while it is the filter. */
export function HelpingKey({ n, on, onTap }) {
  return (
    <div className="neu-g-helpkey" data-helping-key-row>
      <button type="button" className="neu-g-hkey" data-helping-key aria-pressed={on}
        aria-label={'Helping or bringing something, ' + n + (on ? ', showing only these' : ', show only these')} onClick={onTap}>
        <HelpingMark /><b>Helping</b><span>{n}</span>
      </button>
      <span className="neu-g-fine">Helping or bringing something</span>
    </div>
  );
}
