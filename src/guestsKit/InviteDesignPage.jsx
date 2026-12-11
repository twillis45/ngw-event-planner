// DESIGN THIS PAGE (owner, 11/26/2026: "start the card design"). Pushed
// from Your invite. The page a guest opens, shaped here with the fields hostv2's
// InviteDesignSheet saves, through the same rule (lib/inviteDesign):
//   - THE LOOKS DECK first (owner-approved invite renders, frame r2-1,
//     12/4/2026; ./LooksDeck.jsx): the guest's own page wearing each look,
//     swiped side to side, with "Layout: Classic ⌄" and "See them all" under
//     it. It replaced Colors, Arrange and the Layout buttons. From 1024 wide
//     it sits in its own column beside the rest (owner, 12/2/2026);
//   - Your message: the line under the event's name (Start over);
//   - Who it's from: Hosted by, how guests reach you (a phone or an email).
// The reply-by date moved to Rules (lib/inviteRules, renders frame 7a, 12/4/2026).
// Each change saves as it's made, and the preview reloads with it. The photo's
// upload needs hostv2's sign-in, so it stays there for now and says so.
import { useMemo, useState } from 'react';
import { suggestedInviteLine, INVITE_MESSAGE_MAX } from '@app/lib/inviteDeck';
import { hostNameFor, inviteMonogramOn } from '@app/lib/hostNameFor';
import { carriesMonogram, invitePaletteFor } from '@app/lib/inviteTone';
import { contactForStore, contactProblem, formatPhoneUS } from '@app/lib/contactFormat';
import { inviteDesignEdit, storedInviteMessage } from '@app/lib/inviteDesign';
import LooksDeck from './LooksDeck.jsx';
import { readProfile } from './sendKit.jsx';
import { useKitHost } from './kitHost.js';
import { useLayout } from './layout.js';

// THE DEPTH LOOK (hostv2 ?neu=1; canvas IV0-IV7): the host hands the kit the card-as-editor
// (hostv2/src/NeuInviteDesign.jsx) and this page steps aside for it. Without it, the page below is unchanged.
export default function InviteDesignPage(props) {
  const host = useKitHost();
  const Neu = host && host.neuInvite;
  return Neu ? <Neu {...props} /> : <PlainInviteDesignPage {...props} />;
}

function PlainInviteDesignPage({ ev, save, nav, status }) {
  const kitHost = useKitHost();
  const suggestion = useMemo(() => suggestedInviteLine(ev), [ev]);
  const profile = useMemo(readProfile, []);
  const [message, setMessage] = useState(String(ev.deckLine || '').trim() || suggestion);
  const [host, setHost] = useState(() => hostNameFor(ev, profile) || '');
  const [contact, setContact] = useState(String(ev.hostContact || ''));
  // A CONTACT READS ONE WAY (owner, 12/2/2026: "Format verification
  // everywhere."): typed freely; on leaving, a number reads "(240) 555-0123"
  // and an address is tidied; what's wrong is kept and named under the field.
  // The same lib/contactFormat rules as hostv2's ContactInput (#417 flip).
  const [contactEditing, setContactEditing] = useState(false);
  const [contactLeft, setContactLeft] = useState(false);
  const contactWhy = contactLeft ? contactProblem(contact) : null;
  const contactShown = contactEditing || contact.includes('@') ? contact : formatPhoneUS(contact);
  const [problem, setProblem] = useState('');
  const put = (fields) => {
    const ed = inviteDesignEdit(ev, fields);
    if (ed.error) { setProblem(ed.error); return; }
    setProblem('');
    save(ed);
  };
  const pane = useLayout();
  const first = String(host || '').trim().split(/\s+/)[0] || 'you';
  // Signed only when the words are hers (lib/inviteDesign: our suggestion saved unchanged is stored empty).
  const hers = !!storedInviteMessage(ev, message);
  const crestOff = ev.inviteCrest === 'off';
  // THE MONOGRAM SWITCH (owner, 12/6/2026): only on a paper that carries one
  // (Ivory, Plum), and only while the artwork is on (off, it hides the
  // monogram too), so it is never a control that does nothing.
  const monoOffered = !crestOff && carriesMonogram(invitePaletteFor(ev));
  const monoOn = inviteMonogramOn(ev);

  return (
    <main className="view" data-view="invite-design">
      {nav}
      {status}
      {/* THE LOOKS SIT BY THE CARD (owner, 12/2/2026; renders r2-1, 12/4/2026):
          one pane, the deck first; from 1024 (UX_13's split), the deck pinned
          in its own column beside the rest (kit.css .dz-*). */}
      <div className="dz-split" data-design-split>
        <div className="dz-pv" data-design-preview>
          <LooksDeck ev={ev} put={put} height={pane === 'split' ? undefined : 360} />
        </div>
        <div className="dz-ctl">
          <h3 className="sh">Your message <span data-message-count>{message.length} / {INVITE_MESSAGE_MAX}</span></h3>
          <textarea className="gk-field" rows={3} aria-label="Your message" maxLength={INVITE_MESSAGE_MAX} value={message}
            onChange={(e) => setMessage(e.target.value)} onBlur={() => put({ message })} placeholder={suggestion} />
          <p className="fine" data-signed-note>{hers
            ? (String(host || '').trim() ? 'Signed “— ' + first + '.” These are your words.' : 'These are your words.')
            : 'Our line for this event, unsigned. Write your own and it’s signed with your name.'}</p>
          <p className="fine">The first thing guests read, under your event’s name.{' '}
            <button className="link" onClick={() => { setMessage(suggestion); put({ message: suggestion }); }}>Start over</button>
          </p>

          <h3 className="sh">Who it’s from</h3>
          <label className="lbl" htmlFor="dz-host">Hosted by</label>
          <input id="dz-host" className="gk-field" aria-label="Hosted by" maxLength={120} value={host} placeholder="Dana, or Dana & Sam"
            onChange={(e) => setHost(e.target.value)} onBlur={() => put({ hostName: host })} />
          <label className="lbl" htmlFor="dz-contact">How guests reach you</label>
          <input id="dz-contact" className="gk-field" aria-label="How guests reach you" inputMode="email" maxLength={120} value={contactShown}
            placeholder="A cell phone number or an email" aria-invalid={problem || contactWhy ? true : undefined}
            aria-describedby={contactWhy ? 'dz-contact-problem' : undefined} data-contact-kind="contact"
            onFocus={() => setContactEditing(true)}
            onChange={(e) => setContact(e.target.value)}
            onBlur={() => { const saved = contactForStore(contact); setContactEditing(false); setContactLeft(true); setContact(saved); put({ hostContact: saved }); }} />
          {/* Said once, on the page's one problem line: a contact's own fault
              when it has one, else the save's. */}
          {contactWhy ? <p className="fine warn" id="dz-contact-problem" role="status" data-contact-problem="contact" data-design-problem>{contactWhy}</p>
            : problem ? <p className="fine warn" data-design-problem>{problem}</p>
            : <p className="fine">Shows as a “Message {first}” link. Your number is never printed on the invite.</p>}
          {kitHost && kitHost.photoRow
            ? <div data-photo-row>{kitHost.photoRow(host)}</div>
            : kitHost && kitHost.photo
            ? <p className="fine"><button className="link" data-add-photo onClick={kitHost.photo}>Add a photo</button></p>
            : <p className="fine">Your photo is added in the current app for now. <a className="link" href="../hostv2/">Open the current app</a></p>}

          {kitHost && kitHost.hasArtwork && (<>
            <h3 className="sh">Artwork</h3>
            <div className="seg" role="group" aria-label="Artwork" data-artwork>
              {[['On the invite', ''], ['Words only', 'off']].map(([l, v]) => (
                <button key={l} aria-pressed={(crestOff ? 'off' : '') === v} onClick={() => { if ((crestOff ? 'off' : '') !== v) put({ inviteCrest: v }); }}>{l}</button>
              ))}
            </div>
          </>)}
          {monoOffered && (<>
            <h3 className="sh">Monogram</h3>
            <div className="seg" role="group" aria-label="Monogram" data-monogram>
              {[['On the invite', ''], ['Off', 'off']].map(([l, v]) => (
                <button key={l} aria-pressed={(monoOn ? '' : 'off') === v} onClick={() => { if ((monoOn ? '' : 'off') !== v) put({ inviteMonogram: v }); }}>{l}</button>
              ))}
            </div>
          </>)}
        </div>
      </div>
    </main>
  );
}
