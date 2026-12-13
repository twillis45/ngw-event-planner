// ─── THE INVITE AS A NEXT STEP (the depth look, ?neu=1; canvas IV1 + IV7) ────
// The plan's Next step when the step is the invite. The card is the step's
// picture. Before she has said it looks right: "made for you", one key into the
// card. After: "looks right", hold to send (through the existing pre-send check,
// because the hold opens the same send door the plain Send key opens), and a
// quiet way back to the card. Nothing here sends anything by itself.
import { NeuCardPicture, NeuCardFull } from './NeuInviteDesign.jsx';
import { useState } from 'react';
import HoldToSend from './HoldToSend.jsx';
import { inviteRecipients } from '@app/lib/inviteBatch';
import { guestToldMap } from '@app/lib/guestTold';

/** GI4: how the invite goes out, said once: "To 9 guests · 6 by email, 2 by text, 1 to reach" (empty when nobody is left to invite). */
export function routeLine(ev) {
  const r = inviteRecipients(ev && ev.guests, guestToldMap(ev));
  const reach = r.unreachable.length + r.noContact.length;
  const n = r.email.length + r.text.length + reach;
  if (!n) return '';
  const bits = [r.email.length && r.email.length + ' by email', r.text.length && r.text.length + ' by text', reach && reach + ' to reach'].filter(Boolean);
  return 'To ' + n + (n === 1 ? ' guest' : ' guests') + ' · ' + bits.join(', ');
}

/** Who is on the list: everyone who has not said no (the same people the Guests page counts as invited). */
export function listCount(ev) {
  return (Array.isArray(ev && ev.guests) ? ev.guests : []).filter((g) => g && g.rsvp !== 'No').length;
}

export default function NeuInviteStep({ ev, plan, onOpenCard, onSend, previewSrc }) {
  const made = !!(ev && ev.inviteLooksRightAt);
  const n = listCount(ev);
  const route = routeLine(ev);
  const [full, setFull] = useState(false);
  // The small picture opens the card full size (owner 12/10: "details don't show well on phone").
  const pic = (
    <>
      <button type="button" className="neu-ivstep-pic" data-ivstep-pic aria-label="See your invite full size" onClick={() => setFull(true)}>
        <NeuCardPicture plan={plan} width={96} crop={128} plain title="Your invite" src={previewSrc} />
        <span className="neu-ivstep-zoom" aria-hidden="true">Full size</span>
      </button>
      {full && <NeuCardFull plan={plan} src={previewSrc} onClose={() => setFull(false)} />}
    </>
  );
  if (!made) {
    return (
      <div className="neu-ivstep" data-neu-invite-step="made">
        <div className="neu-ivstep-card">
          {pic}
          <div className="neu-ivstep-words">
            <span className="neu-ivstep-eyebrow">Your invite · made for you</span>
            <span className="neu-ivstep-head">Does it look right?</span>
            {route && <span className="neu-ivstep-sub" data-ivstep-route>{route}</span>}
          </div>
        </div>
        <button type="button" className="primary neu-ivstep-look" data-looks-right-open onClick={onOpenCard}>Look at your invite</button>
      </div>
    );
  }
  return (
    <div className="neu-ivstep" data-neu-invite-step="right">
      <div className="neu-ivstep-card">
        {pic}
        <div className="neu-ivstep-words">
          <span className="neu-ivstep-eyebrow">Your invite · looks right</span>
          <span className="neu-ivstep-head">Send it to {n > 0 ? 'the ' + n + ' on your list' : 'your list'}</span>
          {route && <span className="neu-ivstep-sub" data-ivstep-route>{route}</span>}
          {!(ev && ev.rsvpDeadline) && <span className="neu-ivstep-sub">Replies by isn’t set. Guests can still reply.</span>}
        </div>
      </div>
      <HoldToSend className="neu-ivstep-send" onSend={onSend}>Send the invite</HoldToSend>
      <button type="button" className="neu-ivstep-change" data-change-card onClick={onOpenCard}>
        <span className="neu-iv-rowt">Change the card<small>Tap opens it where you left it</small></span>
      </button>
    </div>
  );
}
