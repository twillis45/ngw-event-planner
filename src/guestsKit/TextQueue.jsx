// ─── TEXT THE INVITE, ONE GUEST AT A TIME (owner-approved invite renders,
// frames r2-7 and r2-7b; coordinator rulings 12/4/2026) ─────────────────────
// One row per guest who can only be texted, for the invite or the RSVP nudge. "Text" opens the phone's messages
// app with the invite written; that alone records nothing (UX_07, UX_08: the
// tap proves nothing went out). She marks each one:
//   - swipe right once it's sent: Sent (green), recorded through the sheet's
//     onSent (lib/inviteSend invitesReachedEdit), with Undo under the list;
//   - swipe left to skip: Skip (neutral gray: amber stays for warnings, UX_02),
//     which only moves on and saves nothing;
//   - EVERY SWIPE HAS A TAP (UX_12): tap the name for Sent and Skip.
// The one lit button is Text on the first row not yet marked.
// The gesture is the kit's one sideways swipe (useSwipeStep): past STEP_PX a
// drag right is Sent and a drag left is Skip; a shorter one springs back.
import { useState } from 'react';
import { smsHref } from '@app/lib/inviteBatch';
import useSwipeStep from './useSwipeStep.js';

const phoneLine = (p) => {
  const d = String(p || '').replace(/\D/g, '');
  const ten = d.length === 11 && d[0] === '1' ? d.slice(1) : d;
  return ten.length === 10 ? `(${ten.slice(0, 3)}) ${ten.slice(3, 6)}-${ten.slice(6)}` : String(p || '');
};

const iniOf = (n) => String(n || '').trim().split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();

function TextRow({ g, mark, lit, body, own, pending, onSent, onSkip }) {
  const [open, setOpen] = useState(false);
  const name = g.name || 'This guest';
  const live = !mark;
  // Left (a step forward) skips; right (a step back) marks it sent.
  const { dx, handlers } = useSwipeStep((d) => { if (!live) return; setOpen(false); if (d > 0) onSkip(); else onSent(); });
  const x = live ? dx : 0;
  const status = mark === 'sent' ? 'Sent' : mark === 'skipped' ? 'Skipped' : pending;
  return (
    <div className="swipe tq" data-dir={x > 0 ? 'right' : x < 0 ? 'left' : ''} data-text-guest={g.id} data-mark={mark || undefined}>
      <div className="acts right" aria-hidden="true"><span className="a ok">Sent</span></div>
      <div className="acts left" aria-hidden="true"><span className="a no">Skip</span></div>
      <div className="row tq-row" {...(live ? handlers : {})} style={x ? { transform: `translateX(${x}px)`, transition: 'none' } : undefined}>
        {/* TEXT THE REST (canvas GI6, ?neu=1 only; kit.css keeps it hidden off the flag): her token, lit green once sent. */}
        <i className={'tok tq-tok' + (mark === 'sent' ? ' sent' : '')} aria-hidden="true" data-ini={iniOf(name)} />
        <button className="tq-name nm" aria-expanded={live ? open : undefined} disabled={!live}
          aria-label={live ? `${name}: mark sent or skip` : undefined} onClick={() => setOpen((o) => !o)}>
          <span>{name}</span><small>{phoneLine(g.phone)} · {status}</small>
        </button>
        {mark === 'sent' && <span className="tq-sent" data-sent>Sent <span aria-hidden="true">✓</span></span>}
        {live && <a className={lit ? 'primary tq-text' : 'tq-text'} data-text-one={lit || undefined} href={smsHref(g, body, own)}>Text</a>}
      </div>
      {live && open && (
        <div className="tq-pick">
          <button className="link" data-mark-sent onClick={() => { setOpen(false); onSent(); }}>Sent</button>
          <button className="link" data-mark-skip onClick={() => { setOpen(false); onSkip(); }}>Skip</button>
        </div>
      )}
    </div>
  );
}

/**
 * `list`: the guests to text; `isSent(g)`: recorded as texted; `onSent(g)`
 * records it. `own` (useGuestLinks) puts each guest's own reply link in her text. `what` names the words ('invite' or 'nudge'), and `pending` is a
 * row's line before she marks it, `doneLine` what the list says once all are marked.
 */
export default function TextQueue({ list, body, own = null, isSent, onSent, what = 'invite', pending = 'Not invited yet', doneLine = 'That’s everyone with only a phone number.' }) {
  const [skipped, setSkipped] = useState({});
  const markOf = (g) => (isSent(g) ? 'sent' : skipped[g.id] ? 'skipped' : null);
  const next = list.find((g) => !markOf(g));
  return (
    <section className="tq-list" data-text-list aria-label={'Text the ' + what}>
      <p className="who"><b>Text · {list.length}, one at a time</b></p>
      <p className="fine">Text opens your messages with the {what} written. Swipe right once it’s sent, left to skip. Or tap a name for both.</p>
      <div className="grp">
        {list.map((g) => (
          <TextRow key={g.id} g={g} mark={markOf(g)} lit={next === g} body={body} own={own} pending={pending}
            onSent={() => onSent(g)} onSkip={() => setSkipped((s) => ({ ...s, [g.id]: true }))} />
        ))}
      </div>
      {!next && <p className="fine" role="status">{doneLine}</p>}
    </section>
  );
}
