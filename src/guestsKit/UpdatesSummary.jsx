// ─── THE GUEST SUMMARY BESIDE UPDATES AND QUESTIONS (canvas BX-guests-D / -IL,
// "GI13 beside GA10") ───────────────────────────────────────────────────────
// At 1024 and wider the board is two panes: who is coming on the left, the
// updates and questions on the right. Every number is the shared tally
// (lib/guestTally); the planned count is the one the host set (lib/guestCountFor),
// and when none is set the ring is drawn against the names on the list. The
// Nudge key opens the same nudge sheet the Guests page uses and only appears
// when someone can be reached. Nothing here is a new number.
import { useState } from 'react';
import { guestTally, nudgeLabel } from '@app/lib/guestTally';
import { guestCountFor } from '@app/lib/guestCountFor';
import { tripKind, tripWord } from '@app/lib/tripCopy';
import { nudgeRecipients, nudgeCount } from '@app/lib/replyNudge';
import NudgeSheet from './NudgeSheet.jsx';

const R = 44;
const C = 2 * Math.PI * R;

export default function UpdatesSummary({ ev, save, onOpenGuests }) {
  const [nudge, setNudge] = useState(false);
  // A trip for two invites no one and counts no replies (lib/tripCopy): nothing to summarize.
  if (tripKind(ev) === 'pair') return null;
  const t = guestTally(ev);
  const planned = guestCountFor(ev);
  const of = planned && planned.known ? Math.max(Number(planned.count) || 0, t.coming) : Math.max(t.rows, t.coming);
  const share = of > 0 ? Math.min(1, t.coming / of) : 0;
  let reach = 0;
  try { reach = nudgeCount(nudgeRecipients(ev)); } catch { reach = 0; }
  const tiles = [['Coming', t.coming], ['Maybe', t.maybe], ['No reply', t.notReplied], ['Can’t make it', t.cantMakeIt]];
  return (
    <aside className="gk-sum" data-guest-summary aria-label="Who is coming">
      <span className="gk-sum-eyebrow">{tripKind(ev) ? 'Who’s going · replies' : 'Guests & invite · replies'}</span>
      <div className="gk-sum-ring" data-ring>
        <svg viewBox="0 0 100 100" aria-hidden="true">
          <circle className="gk-sum-track" cx="50" cy="50" r={R} />
          <circle className="gk-sum-arc" cx="50" cy="50" r={R} strokeDasharray={(C * share) + ' ' + C} transform="rotate(-90 50 50)" />
        </svg>
        <span className="gk-sum-big">{t.coming}</span>
        <span className="gk-sum-of">{of ? 'coming of ' + of : 'coming'}</span>
      </div>
      <div className="gk-sum-tiles">
        {tiles.map(([k, n]) => <div key={k} className="gk-sum-tile" data-tile={k}><b>{n}</b><span>{k}</span></div>)}
      </div>
      {reach > 0 && <button type="button" className="gk-sum-key" data-nudge onClick={() => setNudge(true)}>{nudgeLabel(reach)}</button>}
      {onOpenGuests && <button type="button" className="gk-sum-link" data-open-guests onClick={onOpenGuests}>{tripWord(ev, 'openGuests', 'Open the guests ›')}</button>}
      {nudge && <NudgeSheet ev={ev} save={save} onDone={() => setNudge(false)} />}
    </aside>
  );
}
