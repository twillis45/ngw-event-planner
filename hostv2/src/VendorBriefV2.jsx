// VendorBriefV2 — the PUBLIC vendor brief page (?vendor=TOKEN), in hostv2.
//
// MOVED OFF THE FROZEN SHELL (11/13/2026). Until now hostv2 redirected every
// ?vendor= link one directory up to App.js (VendorBriefView +
// PublicVendorBriefRoute), a shell under the A1 freeze and scheduled for
// deletion — so a sold feature lived in code marked for removal. This page is
// its replacement. CONTRACT = that page's behavior, verbatim:
//   · TOKEN is a short server code (lib/api/vendorBrief looksLikeBriefCode) →
//     resolved LIVE from GET /api/public/vendor-brief/{code}; or a legacy
//     self-contained snapshot (the whole brief base64-encoded in the link) →
//     decoded here, no server, works offline. The snapshot can't be gated, so
//     the owner sunset it (11/19/2026): it renders through its event date only.
//   · Only the AUDITED WHITELIST renders (lib/vendorBrief.js buildVendorBriefPayload
//     and its server mirror). Never brief.notes: old snapshots may still CARRY
//     host-private bookkeeping there, and it is never displayed.
//   · Confirm-back ("All good — I'm confirmed" / "Something's off" → on-site
//     name, phone, note → send) only on a server code; idempotent per code.
//
// AND IT FIXES WHAT IT SHOWED (board 2026-11-12, follow-up 1):
//   1. a headcount for vendors who size to it (food & drink, rentals);
//   2. the host's own name, never "your event planner";
//   3. a day-of contact the host can name, instead of always the host.
//
// Light paper only (the guest invite's stationery), 390px-first, no host chrome.
import { useEffect, useMemo, useState } from 'react';
import { isSolemnEvent } from '@app/lib/solemn';
import { BRAND } from '@app/lib/brand';
import { recruitHref } from '@app/lib/acquisition';
import { invitePalette } from '@app/lib/inviteTone';
import { fetchPublicVendorBrief, isVendorBriefApiConfigured, looksLikeBriefCode, submitVendorBriefConfirmation, vendorBriefIdempotencyKey } from '@app/lib/api/vendorBrief';
import { buildConfirmationPayload, encodeReply } from '@app/lib/vendorBriefConfirm';
import { vendorKind, timeLabelOf } from '@app/lib/vendorKinds';
import { clock24 } from '@app/lib/clock';
import { snapshotStillLive } from '@app/lib/vendorBriefSunset';
import { briefShowsHeadcount, briefFeedsGuests, briefDietLine } from '@app/lib/vendorBrief';
import { formatPhoneUS } from '@app/lib/contactFormat';
import { hostNameFor } from '@app/lib/hostNameFor';
import ContactInput from './ContactInput.jsx';
import ContactLink, { contactHref } from './ContactLink.jsx';
import { toneVarsFor } from './inviteShared.js';
import GuestOff from './GuestOff.jsx';
import { clock12 } from '@app/lib/clock';
import { fmtLongSpan } from '@app/lib/doItForMe';
import { formatVenueAddress } from '@app/lib/venueFor';

const TONE = toneVarsFor(invitePalette('light'));

// Unicode-safe base64 — the inverse of eventPool's b64encode (and App.js's).
// URLSearchParams turns a literal '+' into a space, and atob DROPS spaces, so
// a '+' in an unencoded link is put back before decoding.
function decodeSnapshot(token) {
  try {
    const b64 = String(token || '').replace(/ /g, '+');
    let b;
    try {
      const bin = atob(b64);
      b = JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0))));
    } catch { b = JSON.parse(atob(b64)); } // older ASCII-only links
    return (b && b.vendorName) ? b : null;
  } catch { return null; }
}

const fmtTime12 = clock12;
const fmtDate = (d) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(d || ''));
  if (!m) return String(d || '');
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]))
    .toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
};
const safeLogo = (src) => (/^(data:image\/|https:\/\/)/i.test(String(src || '')) ? src : null);

// Who the brief is FROM. A planner's business name, else the host's own name,
// else the person in the profile — and with none, a neutral "the host", never
// "your event planner" (finding 2): most people sending a brief are hosting.
// hostNameFor reads the brief's host line, then the profile name (plannerName): an address is neither.
const senderOf = (b) => String(b.plannerBusiness || '').trim() || hostNameFor(b, { name: b.plannerName });

// Who the vendor calls on the day: the contact the host named for this event
// (finding 3), else the host.
function dayOfContact(b) {
  const name = String(b.briefContactName || '').trim();
  const phone = String(b.briefContactPhone || '').trim();
  if (name || phone) return { name, phone, email: '', website: '', ig: '', named: true };
  return {
    name: hostNameFor({ hostName: b.plannerName }) || hostNameFor(b),   // her name, else the host line; never an address
    phone: String(b.plannerPhone || '').trim(),
    email: String(b.plannerEmail || '').trim(),
    website: String(b.plannerWebsite || '').trim(),
    ig: String(b.plannerIG || '').trim(),
    named: false,
  };
}

function Holding({ title, body, busy }) {
  return (
    <div className="stagewrap"><div className="app" style={TONE}><div className="content">
      <section style={{ paddingTop: 120, textAlign: 'center' }} aria-busy={busy ? 'true' : undefined}>
        <div className="eyebrow">The details</div>
        {title && <h1 className="mega" style={{ fontSize: 'var(--t-display-l)', lineHeight: 1.1 }}>{title}</h1>}
        <p className="mega-sub" style={{ fontSize: 'var(--t-body-s)' }} aria-live="polite">{body}</p>
      </section>
    </div></div></div>
  );
}

export default function VendorBriefV2({ token }) {
  const decoded = useMemo(() => decodeSnapshot(token), [token]);
  // G90 (owner ruling 11/19/2026): an old self-contained link shows through its
  // event date, then reads as not live (lib/vendorBriefSunset).
  const expired = !!decoded && !snapshotStillLive(decoded);
  const snapshot = expired ? null : decoded;
  const isCode = !decoded && looksLikeBriefCode(token);
  // undefined = resolving, null = not found, object = the live brief
  const [resolved, setResolved] = useState(isCode ? undefined : null);
  useEffect(() => {
    let cancelled = false;
    if (!isCode) return undefined;
    (async () => {
      const b = isVendorBriefApiConfigured() ? await fetchPublicVendorBrief(token) : null;
      if (!cancelled) setResolved(b && b.vendorName ? b : null);
    })();
    return () => { cancelled = true; };
  }, [token, isCode]);

  const brief = snapshot || resolved;
  if (brief && brief.calledOff) return <BriefOff brief={brief} />;
  if (brief) return <BriefPage brief={brief} briefCode={snapshot ? null : token} />;
  if (isCode && resolved === undefined) return <Holding busy body="Loading the details…" />;
  // Invalid, revoked, or corrupt token.
  return <Holding title="This link isn’t live anymore" body="Ask whoever sent it for a fresh link." />;
}

// Called off: whoever was booked is told, and by whom they will hear.
function BriefOff({ brief: b }) {
  const host = hostNameFor({ hostName: b.plannerName }) || hostNameFor(b);
  return (
    <GuestOff surface="vendor-off" name={b.eventName} head="This event is off." style={TONE}>
      <p className="inv2-fine">{host || 'Your host'} will be in touch about your booking.</p>
    </GuestOff>
  );
}

function BriefPage({ brief: b, briefCode }) {
  const [copied, setCopied] = useState(false);
  const sender = senderOf(b);
  const fromLine = sender ? `From ${sender}` : 'From the host';
  const contact = dayOfContact(b);
  const logo = safeLogo(b.plannerLogo);
  const ros = Array.isArray(b.ros) ? b.ros : [];
  const guestCount = Number(b.guestCount) > 0 && briefShowsHeadcount(b.category) ? Number(b.guestCount) : null;
  const dietLine = briefFeedsGuests(b.category) ? briefDietLine(b.dietCounts) : '';
  const cueWhen = (r) => fmtTime12(r.time) || String(r.rel || '');
  // Every day, the hour the host set, and the one place line (audit 2, lane E
  // P0-4, P1-1, P1-2): the readers the host's app and every guest page use.
  const ev = { date: b.eventDate, endDate: b.endDate, venue: b.venue, venueAddress: b.venueAddress, venueStreet: b.venueStreet,
    venueCity: b.venueCity, venueState: b.venueState, venueZip: b.venueZip, venueKind: b.venueKind, venueConfirmed: b.venueConfirmed };
  const days = b.eventDate ? (fmtLongSpan(ev) || fmtDate(b.eventDate)) : '';
  const starts = fmtTime12(b.startTime);
  const ends = fmtTime12(b.endTime);
  // Their time in the kind's own word, "Your arrival time" for a vendor who arrives (5.10).
  const word = timeLabelOf({ category: b.category });
  const timeWord = word === 'Arrives' ? 'Your arrival time' : word;
  const where = formatVenueAddress(ev);

  const textBrief = [
    sender ? `${sender} — The details` : 'The details',
    `Event: ${b.eventName || 'Event'}`,
    days,
    starts ? `Guests arrive: ${starts}` : '',
    ends ? `Ends: ${ends}` : '',
    where ? `Venue: ${where}` : '',
    '',
    `${b.vendorName}${b.category ? ` — ${b.category}` : ''}`,
    b.arrivalTime ? `${word === 'Arrives' ? 'Arrival' : word}: ${fmtTime12(b.arrivalTime)}` : '',
    guestCount ? `Guests: ${guestCount}` : '',
    dietLine ? `Dietary: ${dietLine}` : '',
    '',
    ...ros.map((r) => `${cueWhen(r)}  ${r.segment || ''}${r.location ? ` — ${r.location}` : ''}${r.notes ? `\n  ${r.notes}` : ''}`),
    '',
    // briefNote ONLY — never the legacy `notes` an old snapshot may carry.
    b.briefNote ? `Notes: ${b.briefNote}` : '',
    '',
    contact.name ? `Day-of contact: ${contact.name}` : '',
    contact.phone ? `Phone: ${formatPhoneUS(contact.phone)}` : '',
    contact.email ? `Email: ${contact.email}` : '',
    contact.website ? `Web: ${contact.website}` : '',
  ].join('\n').replace(/\n{3,}/g, '\n\n').trim();
  const copyBrief = () => navigator.clipboard?.writeText(textBrief)
    .then(() => { setCopied(true); setTimeout(() => setCopied(false), 2000); }).catch(() => {});

  return (
    <div className="stagewrap vb2-stage">
      <div className="app" style={TONE}><div className="content vb2-content">
        <section className="inv2 vb2" data-surface="vendor-brief-v2">
          <div className="inv2-sheet">
            <div className="inv2-mast lp"><span>The details</span><span className="mr" aria-hidden /><span className="vb2-from">{fromLine}</span></div>
            {logo && <img className="vb2-logo" src={logo} alt={sender} />}
            <h1 className="inv2-name lp-display">{b.eventName || 'Event'}</h1>
            {(days || starts || ends) && (
              <p className="inv2-fine vb2-when" data-brief="when">{[days, starts, ends && `ends ${ends}`].filter(Boolean).join(' · ')}</p>
            )}
            {where && <p className="inv2-fine vb2-tight" data-brief="where">{where}</p>}
            {where && <div className="vb2-links"><ContactLink kind="map" value={where} /></div>}
            <hr className="inv2-rule" />

            {b.contactName && <p className="inv2-fine">Hi {b.contactName},</p>}
            <div className="inv2-val vb2-vendor">{b.vendorName}</div>
            {b.category && <p className="inv2-fine vb2-tight">{b.category}</p>}

            {b.arrivalTime && (<>
              <div className="inv2-label" data-brief="time-word">{timeWord}</div>
              <div className="vb2-arrival">{fmtTime12(b.arrivalTime)}</div>
            </>)}

            {guestCount && (<>
              <div className="inv2-label">Guests</div>
              <div className="inv2-val" data-brief="guest-count">{guestCount} {guestCount === 1 ? 'guest' : 'guests'}</div>
              {dietLine && <p className="inv2-fine vb2-tight" data-brief="diet">{dietLine}</p>}
            </>)}

            {ros.length > 0 && (<>
              <div className="inv2-label">Your part of the day</div>
              <ol className="vb2-ros">
                {ros.map((r, i) => (
                  <li key={r.id || i}>
                    <span className="vb2-ros-when">{cueWhen(r)}</span>
                    <span>
                      <span className="vb2-ros-seg">{r.segment}</span>
                      {r.location && <span className="vb2-ros-sub">{r.location}</span>}
                      {r.notes && <span className="vb2-ros-sub">{r.notes}</span>}
                    </span>
                  </li>
                ))}
              </ol>
            </>)}

            {b.briefNote && (<>
              <div className="inv2-label">A note for you</div>
              <p className="vb2-note">{b.briefNote}</p>
            </>)}

            {(contact.name || contact.phone || contact.email) && (<>
              <div className="inv2-label">Your day-of contact</div>
              <div className="vb2-contact" data-brief="day-of-contact">
                {contact.name && <div className="inv2-val vb2-tight">{contact.name}</div>}
                {!contact.named && sender && sender !== contact.name && <p className="inv2-fine vb2-tight">{sender}</p>}
                {/* Glyph and word (ContactLink); a number or address that is not
                    well-formed stays plain text, never a link that goes nowhere. */}
                <div className="vb2-links">
                  <ContactLink kind="call" value={contact.phone} detail={formatPhoneUS(contact.phone)} />
                  <ContactLink kind="email" value={contact.email} detail={contact.email} />
                  <ContactLink kind="web" value={contact.website} detail={contact.website} />
                </div>
                {contact.phone && !contactHref('call', contact.phone) && <p className="inv2-fine vb2-tight">{contact.phone}</p>}
                {contact.email && !contactHref('email', contact.email) && <p className="inv2-fine vb2-tight">{contact.email}</p>}
                {contact.website && !contactHref('web', contact.website) && <p className="inv2-fine vb2-tight">{contact.website}</p>}
                {contact.ig && <p className="inv2-fine vb2-tight">{contact.ig}</p>}
              </div>
            </>)}

            {briefCode && (
              <ConfirmBlock briefCode={briefCode} contactName={b.contactName || ''} priorState={b.confirmState || null} sender={sender}
                timeAsk={b.arrivalTime ? '' : ((vendorKind(b.category).time || {}).question || '')} changed={!!b.changedSinceAnswer} />
            )}

            <div className="actions-row vb2-tools">
              <button className="mini" onClick={copyBrief}>{copied ? 'Copied' : 'Copy the details'}</button>
              <button className="mini" onClick={() => window.print()}>Print the details</button>
            </div>
          </div>
          <p className="inv2-fine vb2-foot">{fromLine}</p>
          {/* "Plan yours" (Marketing & Pricing board, 11/18/2026): vendors plan
              their own family events too. The same quiet line as the invite's,
              tagged as coming from a vendor brief; never on a solemn event (the
              brief carries the event's name, not its type, so the name decides). */}
          {!isSolemnEvent({ name: b.eventName }) && (
            <p className="grounding" style={{ marginTop: 'var(--sp-3)', textAlign: 'center' }}>
              <a data-plan-yours href={typeof window !== 'undefined' ? recruitHref(window.location.origin + window.location.pathname, { from: 'vendor' }) : '/'}
                className="tap-44" style={{ color: 'inherit', fontWeight: 650, textDecoration: 'none' }}>
                Hosting something of your own? Plan it free with {BRAND.full} →
              </a>
            </p>
          )}
          <div className="inv2-wordmark">{BRAND.full}<span className="inv2-wm-dot" aria-hidden="true" /></div>
        </section>
      </div></div>
    </div>
  );
}

// Confirm-back (Phase 2A — capture only). Submits to the server keyed by the
// brief code; idempotent, so retries and changed answers update one row. It
// never mutates the event, vendor status, or logs.
function ConfirmBlock({ briefCode, contactName, priorState, sender, timeAsk, changed }) {
  const [mode, setMode] = useState('idle');   // idle | choose | form | submitting | done | error
  const [state, setState] = useState('confirm');
  const [name, setName] = useState(contactName || '');
  const [phone, setPhone] = useState('');
  const [note, setNote] = useState('');
  const [arrival, setArrival] = useState('');
  const [doneState, setDoneState] = useState(priorState);
  const to = sender || 'the host';

  const startForm = (s) => { setState(s); setMode('form'); };
  const confirming = state === 'confirm';
  // No time on the plan: she is asked for it before anything reads "confirmed" (6.V1).
  const needsTime = confirming && !!timeAsk && !arrival;
  const needsNote = state === 'question' && !note.trim();
  const missing = needsTime ? 'Add your time first.' : needsNote ? 'Type your question first.' : '';
  const submit = async () => {
    setMode('submitting');
    try {
      const reply = encodeReply(state, { arrival: confirming ? arrival : '', note });
      await submitVendorBriefConfirmation(
        briefCode,
        buildConfirmationPayload(vendorBriefIdempotencyKey(briefCode), reply.state, { onSiteName: name, onSitePhone: phone, note: reply.note }),
      );
      setDoneState(state);
      setMode('done');
    } catch {
      setMode('error');
    }
  };

  if (mode === 'done' || (mode === 'idle' && doneState)) {
    const confirmed = doneState === 'confirmed' || doneState === 'confirm';
    return (
      <div className="vb2-confirm" data-confirm={confirmed ? 'confirmed' : 'issue'} role="status">
        <div className="inv2-val">{confirmed ? 'You’re confirmed — thanks.' : doneState === 'question' ? `Your question was sent to ${to}.` : doneState === 'cant' ? `Your answer was sent to ${to}.` : `Your note was sent to ${to}.`}</div>
        <button className="mini" onClick={() => setMode('choose')}>Update your response</button>
      </div>
    );
  }

  if (mode === 'idle' || mode === 'choose') {
    return (
      <div className="vb2-confirm">
        {changed && <p className="inv2-fine" data-brief="changed">This changed since you answered. Please check again.</p>}
        <div className="inv2-label">Confirm with {to}</div>
        <div className="actions-row vb2-choices">
          <button className="cta" onClick={() => startForm('confirm')}>All good — I'm confirmed</button>
          <button className="mini" onClick={() => startForm('cant')}>I can’t make it</button>
          <button className="mini" onClick={() => startForm('question')}>Ask a question</button>
          <button className="mini" onClick={() => startForm('off')}>Something's off</button>
        </div>
      </div>
    );
  }

  return (
    <div className="vb2-confirm">
      <div className="inv2-label">{confirming ? 'Confirm your details' : state === 'question' ? `Ask ${to} a question` : state === 'cant' ? `Tell ${to} you can’t make it` : `Tell ${to} what’s off`}</div>
      {confirming && timeAsk && (<>
        <p className="inv2-fine">{timeAsk}</p>
        <input className="field" type="time" aria-label="Your time" value={clock24(arrival)} onChange={(e) => setArrival(e.target.value)} />
      </>)}
      <input className="field" placeholder="On-site contact name" aria-label="On-site contact name" value={name} onChange={(e) => setName(e.target.value)} />
      <ContactInput kind="phone" label="On-site phone" className="field" placeholder="On-site phone" value={phone} onWrite={setPhone} problemClassName="inv2-fine contact-problem-guest" />
      <textarea className="field" rows={3} aria-label="Note"
        placeholder={confirming ? `Anything ${to} should know (optional)` : state === 'question' ? 'Your question' : state === 'cant' ? 'What happened (optional)' : 'What’s off?'}
        value={note} onChange={(e) => setNote(e.target.value)} />
      {mode === 'error' && (
        <p className="grounding vb2-error" role="alert">That didn’t go through. Check your connection and try again.</p>
      )}
      <div className="actions-row">
        <button className="cta" onClick={submit} disabled={mode === 'submitting' || !!missing}>
          {mode === 'submitting' ? 'Sending…' : `Send to ${to}`}
        </button>
        <button className="mini" onClick={() => setMode(doneState ? 'done' : 'idle')}>Cancel</button>
      </div>
      {missing && <p className="inv2-fine" data-brief="send-missing">{missing}</p>}
    </div>
  );
}
