// HelperLinkV2 — the PUBLIC page a host's helper opens (?helper=CODE).
//
// Helper link, owner-approved 11/15/2026, FREE. A host gave Jordan a job
// ("brings the stuffing"); Jordan's text from the host carries this link.
// No sign-in: the unguessable code is the only credential. The page shows who
// is asking, the event, and Jordan's own jobs — the server's whitelist
// (backend/app/routers/helper_link.py), nothing else — and two answers:
// "I've got it" / "I can't" (+ an optional note). The answer can be changed
// later, and it lands in the host's plan.
//
// Same paper as the vendor brief (VendorBriefV2): light stationery, 390px
// first, no host chrome, and the brief's own classes rather than new ones.
import { useEffect, useMemo, useState } from 'react';
import { BRAND } from '@app/lib/brand';
import { invitePalette, inviteTone, invitePaletteFor, inviteSheetVars } from '@app/lib/inviteTone';
import { fetchPublicHelperLink, isHelperLinkApiConfigured, submitHelperAnswer, helperIdempotencyKey } from '@app/lib/api/helperLink';
import { fmtLongSpan } from '@app/lib/doItForMe';
import { formatVenueAddress } from '@app/lib/venueFor';
import { toneVarsFor } from './inviteShared.js';
import { hostNameFor } from '@app/lib/hostNameFor';
import { clock12 } from '@app/lib/clock';
import { endTimeLine, eventTimeLine } from '@app/lib/eventWhen';
import { isCalledOff, offHeadline } from '@app/lib/offState';
import { rainRow } from '@app/lib/rainWords';
import GuestOff from './GuestOff.jsx';
import { trackHelperAnswered } from '@app/lib/flowAnalytics';

const TONE = toneVarsFor(invitePalette('light'));

const fmtTime12 = clock12;

function Holding({ title, body, busy }) {
  return (
    <div className="stagewrap"><div className="app" style={TONE}><div className="content">
      <section style={{ paddingTop: 120, textAlign: 'center' }} aria-busy={busy ? 'true' : undefined}>
        <div className="eyebrow">Your job</div>
        {title && <h1 className="mega" style={{ fontSize: 'var(--t-display-l)', lineHeight: 1.1 }}>{title}</h1>}
        <p className="mega-sub" style={{ fontSize: 'var(--t-body-s)' }} aria-live="polite">{body}</p>
      </section>
    </div></div></div>
  );
}

export default function HelperLinkV2({ code }) {
  // undefined = loading, null = not found, object = this helper's page
  const [h, setH] = useState(undefined);
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const p = isHelperLinkApiConfigured() ? await fetchPublicHelperLink(code) : null;
      if (!cancelled) setH(p && Array.isArray(p.jobs) && p.jobs.length ? p : null);
    })();
    return () => { cancelled = true; };
  }, [code]);
  if (h === undefined) return <Holding busy body="Loading your job…" />;
  if (!h) return <Holding title="This link isn’t live anymore" body="Ask whoever sent it for a fresh one." />;
  if (isCalledOff(h)) {
    const paper = invitePalette(inviteTone({ name: h.eventName, date: h.eventDate, type: h.type, inviteStyle: h.inviteStyle }));
    return (
      <GuestOff surface="helper-off" style={toneVarsFor(paper)} tone={paper.dark ? 'inv2-dark' : ''} name={h.eventName} head={offHeadline({ type: h.type, name: h.eventName })}>
        <p className="inv2-fine">You don’t need to do anything. Thank you for offering to help.</p>
      </GuestOff>
    );
  }
  return <HelperPage h={h} code={code} />;
}

function HelperPage({ h, code }) {
  const host = hostNameFor(h);   // never an address (hostNameFor)
  const to = host ? host.split(/\s+/)[0] : 'the host';
  const first = String(h.helperName || '').trim().split(/\s+/)[0];
  // The payload as the event shape the outward readers take (helper_link.py
  // helper_event): every day of the span, and the one place line, street,
  // City, ST ZIP, as the host sees it (audit 2, lane E P0-4, P1-1).
  const ev = { date: h.eventDate, endDate: h.endDate, venue: h.venue, venueAddress: h.venueAddress, venueStreet: h.venueStreet,
    venueCity: h.venueCity, venueState: h.venueState, venueZip: h.venueZip, venueKind: h.venueKind, venueConfirmed: h.venueConfirmed };
  // The time guests are told (lib/eventWhen.eventTimeLine; the helper email
  // reads outward.time_line): a meal's helper sees arrival and dinner, not the
  // dinner hour alone (real-delivery run 12/1/2026).
  const times = { date: h.eventDate, endDate: h.endDate, endTime: h.endTime, startTime: h.startTime, startTimeMeans: h.startTimeMeans, arrivalLeadMin: h.arrivalLeadMin };
  const when = [fmtLongSpan(ev), endTimeLine(times) || eventTimeLine(times)].filter(Boolean).join(' · ');
  const where = formatVenueAddress(ev);
  const jobs = h.jobs || [];
  // MATCH NOTE TO INVITE (owner markup 12/11/2026): her page wears the paper
  // the guests' invite wears — the same readers InviteV2 uses (lib/inviteTone),
  // fed the host's style and occasion from the payload. An older server that
  // sends neither gets today's stock, exactly as before.
  const look = { name: h.eventName, date: h.eventDate, type: h.type, inviteStyle: h.inviteStyle };
  const tone = (() => { try { return inviteTone(look); } catch { return 'light'; } })();
  const pal = invitePalette(tone);
  const toneVars = useMemo(() => toneVarsFor(pal), [tone]); // eslint-disable-line react-hooks/exhaustive-deps
  const colors = useMemo(() => { try { return invitePaletteFor(look); } catch { return null; } }, [h.inviteStyle, h.type, h.eventName, h.eventDate]); // eslint-disable-line react-hooks/exhaustive-deps
  const toneClass = pal.dark ? ' inv2-dark' : tone === 'muted' ? ' inv2-muted' : '';
  const paper = colors && colors.finish;
  return (
    <div className="stagewrap vb2-stage">
      <div className="app" style={toneVars}><div className="content vb2-content">
        <section className={'inv2 vb2' + toneClass} data-surface="helper-link-v2">
          <div className="inv2-sheet"
            data-pal={colors ? colors.key + (colors.index ? ':' + colors.index : '') : undefined}
            data-paper={paper ? colors.key : undefined}
            data-finish={paper ? colors.finish : undefined}
            data-stock={colors && colors.stock ? colors.stock : undefined}
            data-foil={paper ? (colors.foil && colors.foilGradient ? 'on' : 'off') : undefined}
            data-metal={paper ? colors.metal : undefined}
            style={{ ...(colors ? inviteSheetVars(colors) : {}),
              ...(paper && colors.foil && colors.foilGradient ? { '--foil': colors.foilGradient } : {}),
              ...(colors && colors.outline ? { '--outline': colors.outline, '--field': colors.field } : {}),
              ...(paper && colors.metal !== 'gold' ? { '--hue-deep': colors.hue, '--yes': colors.accent } : {}) }}>
            <div className="inv2-mast lp"><span>{jobs.length === 1 ? 'Your job' : 'Your jobs'}</span><span className="mr" aria-hidden /><span className="vb2-from">{host ? `From ${host}` : 'From the host'}</span></div>
            <h1 className="inv2-name lp-display">{h.eventName || 'The party'}</h1>
            {when && <p className="inv2-fine vb2-when">{when}</p>}
            {h.rainDate && <p className="inv2-fine vb2-tight" data-helper="rain">{rainRow(h.rainDate)}</p>}
            {where && <p className="inv2-fine vb2-tight" data-helper="where">{where}</p>}
            <hr className="inv2-rule" />
            {first && <p className="inv2-fine">Hi {first},</p>}
            <p className="inv2-fine vb2-tight">{host ? `${host} is counting on you for:` : 'The host is counting on you for:'}</p>
            <ol className="vb2-ros" data-helper="jobs">
              {jobs.map((j, i) => (
                <li key={i}>
                  {j.time ? <span className="vb2-ros-when">{fmtTime12(j.time) || j.time}</span> : null}
                  <span className="vb2-ros-seg">{j.label}</span>
                </li>
              ))}
            </ol>
            <AnswerBlock code={code} to={to} prior={h.answer || null} startDeclined={startsDeclined()} />
          </div>
          <p className="inv2-fine vb2-foot">{host ? `From ${host}` : 'From the host'}</p>
          <div className="inv2-wordmark">{BRAND.full}<span className="inv2-wm-dot" aria-hidden="true" /></div>
        </section>
      </div></div>
    </div>
  );
}

// The email's "I can't" opens this page with ?answer=declined (audit 2, lane
// E P2-4): it lands on the "can't" note, one tap from sending. Opening the link
// sends nothing by itself, so a mail scanner that follows it records nothing.
const startsDeclined = () => {
  try { return new URLSearchParams(window.location.search).get('answer') === 'declined'; } catch { return false; }
};

// The answer. Idempotent per code, so a retry or a changed mind updates one
// row. A failed send says so and keeps what was typed — never a fake "done".
function AnswerBlock({ code, to, prior, startDeclined }) {
  const [mode, setMode] = useState(startDeclined ? 'note' : prior ? 'done' : 'choose');   // choose | note | ask | sending | done | error
  const [answer, setAnswer] = useState(prior);                     // { state, note }
  const [note, setNote] = useState((prior && prior.note) || '');
  const [pending, setPending] = useState(startDeclined ? 'declined' : null);   // the state being sent
  // Which form is open while it sends or fails: the "can't" note, or a question
  // under a yes (owner 12/11/2026 markup: "allow helper to ask question").
  const [form, setForm] = useState(startDeclined ? 'note' : null);

  const send = async (state, n) => {
    setPending(state);
    setMode('sending');
    try {
      await submitHelperAnswer(code, { idempotency_key: helperIdempotencyKey(code), state, note: n || null });
      setAnswer({ state, note: n || null });
      setMode('done');
      setForm(null);
      // Yes or no, after the server took it; never the note. Through track(),
      // so the same opt-out as the guest invite page's invite_viewed applies.
      trackHelperAnswered(state);
    } catch {
      setMode('error');
    }
  };

  if (mode === 'done' && answer) {
    const yes = answer.state === 'confirmed';
    return (
      <div className="vb2-confirm" data-answer={yes ? 'confirmed' : 'declined'} role="status">
        <div className="inv2-val">{yes ? `You’re on it — ${to} will see that in the plan.` : `${to} will see that you can’t make it.`}</div>
        {answer.note && <p className="vb2-note" data-helper-said>{yes ? <span className="vb2-note-k">Your question</span> : null}“{answer.note}”</p>}
        <div className="actions-row vb2-choices">
          {yes && <button className="mini" data-helper-ask onClick={() => { setNote(answer.note || ''); setForm('ask'); setMode('ask'); }}>{answer.note ? 'Change my question' : `Ask ${to} a question`}</button>}
          <button className="mini" onClick={() => { setForm(null); setMode('choose'); }}>Change my answer</button>
        </div>
      </div>
    );
  }

  if (!form && (mode === 'choose' || mode === 'sending' || mode === 'error')) {
    return (
      <div className="vb2-confirm">
        <div className="inv2-label">Can you do it?</div>
        <div className="actions-row vb2-choices">
          <button className="cta" disabled={mode === 'sending'} onClick={() => send('confirmed', '')}>
            {mode === 'sending' ? 'Sending…' : 'I’ve got it'}
          </button>
          <button className="mini" disabled={mode === 'sending'} onClick={() => { setPending('declined'); setNote(''); setForm('note'); setMode('note'); }}>I can’t</button>
        </div>
        {mode === 'error' && <p className="grounding vb2-error" role="alert">That didn’t go through. Check your connection and try again.</p>}
      </div>
    );
  }

  // A question rides on the yes: the answer stays "I've got it" and the words go
  // to the host's plan beside it. One note per helper, so a new question replaces the last.
  const asking = form === 'ask';
  return (
    <div className="vb2-confirm">
      <div className="inv2-label">{asking ? `Ask ${to}` : `Tell ${to} you can’t`}</div>
      <textarea className="field" rows={3} aria-label={asking ? 'Your question' : 'Note'} maxLength={500}
        placeholder={asking ? `What do you want to ask ${to}?` : `Anything ${to} should know (optional)`}
        value={note} onChange={(e) => setNote(e.target.value)} />
      {asking && <p className="grounding vb2-fine">{to} sees it in the plan, beside your yes. Nothing else changes.</p>}
      {mode === 'error' && <p className="grounding vb2-error" role="alert">That didn’t go through. Check your connection and try again.</p>}
      <div className="actions-row">
        <button className="cta" disabled={mode === 'sending' || (asking && !note.trim())} onClick={() => send(asking ? 'confirmed' : 'declined', note.trim())}>
          {mode === 'sending' ? 'Sending…' : asking ? 'Send my question' : `Send to ${to}`}
        </button>
        <button className="mini" onClick={() => { setForm(null); setMode(answer ? 'done' : 'choose'); }}>Cancel</button>
      </div>
    </div>
  );
}
