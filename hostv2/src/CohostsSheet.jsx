// CohostsSheet — "Co-hosts" (owner ruling 11/16/2026: "per-event co-host").
//
// The HOST invites someone by email to this one event. When they sign in with
// that email, they can see and change this plan, and nothing else of the
// host's: no other events, and they cannot delete this one or invite others
// (supabase/migrations/026, backend/app/routers/cohosts.py).
// A CO-HOST sees who they are here and can leave.
// Signed out, or a plan not yet saved: the sheet says so and offers the way in —
// "Sign in" (onSignIn, the same sheet the keep-this-plan banner opens). It said
// "Sign in … first" with no button to do it (design audit 11/20/2026).
import { useEffect, useState } from 'react';
import ContactInput from './ContactInput.jsx';
import { cleanEmail, emailProblem } from '@app/lib/contactFormat';
import { track as trackEvent, EVENTS as ANALYTICS } from '@app/lib/analytics';
import { listCohosts, inviteCohost, removeCohost, leaveCohostedEvent, isCohostApiConfigured, setCohostRoles, myCohostRoles } from '@app/lib/api/cohosts';
import { COHOST_ROLES } from '@app/lib/cohostRoles';
import BusyLine from './BusyLine.jsx';
import { cohostsHeadline } from '@app/lib/sectionHeadlines';
import { Eyebrow, BigValue, GuideLine } from './parity/askKit';
import { neuIsOn } from './DoneCard.jsx';
import HoldToConfirm from './HoldToConfirm.jsx';
import { whyOff, WhyOff } from './whyOff.jsx';

// THE DEPTH LOOK (?neu=1; canvas CO1): what co-hosts are, how one is added, and the one thing that stands in the way.
// It stands in when there is nothing to list or invite yet, instead of a blank sheet: signed out (a co-host joins the
// SAVED plan, so signing in is the requirement), or a build with no co-host service switched on (then nothing is
// offered that would not work). No co-host is shown that the list did not return.
// The one heading the signed-out page draws; the desktop plate reads it too.
export const COHOSTS_HOW = 'How it works';
function NeuCohostsIntro({ signedIn, configured, onSignIn }) {
  return (
    <div data-cohosts data-role="host" data-neu-cohosts-intro>
      <p className="neu-co-lead">Plan this event with someone. They can see and change this plan — not your other events, and they can’t delete it or invite others.</p>
      <div className="neu-co-how" data-neu-cohosts-how>
        <p className="neu-co-h">{COHOSTS_HOW}</p>
        <ol>
          <li>You add their email.</li>
          <li>They sign in with that email.</li>
          <li>The plan opens for them, and you choose what they can change.</li>
        </ol>
      </div>
      {!signedIn ? (
        <div className="neu-co-need" data-cohosts-signed-out>
          <i className={'neu-light ' + (onSignIn ? 'is-needs' : 'is-open')} aria-hidden="true" />
          <p>{onSignIn ? 'Co-hosts join the saved plan, so you sign in first.' : 'Co-hosts join a saved plan, and accounts aren’t switched on in this version, so none can be added yet. Nothing has been sent to anyone.'}</p>
        </div>
      ) : !configured ? (
        <div className="neu-co-need" data-cohosts-unavailable>
          <i className="neu-light is-open" aria-hidden="true" />
          <p>Adding a co-host isn’t switched on in this version yet. Nothing has been sent to anyone.</p>
        </div>
      ) : null}
      {!signedIn && onSignIn ? <button type="button" className="neu-key is-lit neu-co-key" data-signin-from-sheet onClick={onSignIn}><i className="neu-light is-now" aria-hidden="true" />Sign in</button> : null}
    </div>
  );
}

// The strong headline (owner, 11/29/2026; UX_12 §4): the people planning with
// her, from the list this sheet loads, or the invite question.
const Headline = ({ h }) => (
  <div className="sect-headline" data-section-headline>
    <Eyebrow>{h.label}</Eyebrow>
    <BigValue>{h.figure}</BigValue>
    {h.sub ? <GuideLine>{h.sub}</GuideLine> : null}
  </div>
);

// WHAT A CO-HOST MAY CHANGE (concept C14, owner 12/8/2026). For each co-host the
// host picks, per role, "Only me" or "Co-hosts too". The database enforces
// money, the run of show and hand-offs (migration 041); the server enforces
// messaging. A role the server has not switched on yet (no `roles` on the row)
// shows nothing — never a switch that does nothing.
function RoleSwitches({ roles, busy, onSet }) {
  return (
    <div data-cohost-roles style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-2)', margin: 'var(--sp-2) 0 var(--sp-1)' }}>
      <span className="shelf-label">What they can do</span>
      {COHOST_ROLES.map((r) => {
        const on = !!roles[r.key];
        return (
          <div key={r.key} data-role-key={r.key} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <span style={{ fontSize: 'var(--t-row-sub)' }}>{r.label}</span>
            <span className="actions-row" role="group" aria-label={r.label} style={{ gap: 6 }}>
              <button type="button" className="mini" aria-pressed={!on} disabled={busy} data-role-only-me onClick={() => on && onSet(r.key, false)}>Only me</button>
              <button type="button" className="mini" aria-pressed={on} disabled={busy} data-role-cohosts-too onClick={() => !on && onSet(r.key, true)}>Co-hosts too</button>
            </span>
          </div>
        );
      })}
    </div>
  );
}

export default function CohostsSheet({ event, signedIn, onLine, onLeft, onSignIn }) {
  const isCohost = Boolean(event._cohostOf);
  const [state, setState] = useState(undefined);      // undefined · { cohosts } · { error }
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState('');
  const [warn, setWarn] = useState('');
  const [confirm, setConfirm] = useState('');
  const [err, setErr] = useState('');
  const [sentTo, setSentTo] = useState('');

  const load = async () => {
    const r = await listCohosts(event.id);
    setState(r.ok ? { cohosts: r.cohosts || [] } : { error: r.reason });
  };
  useEffect(() => { if (signedIn && !isCohost && isCohostApiConfigured()) load(); }, [event.id, signedIn]); // eslint-disable-line react-hooks/exhaustive-deps
  const [myRoles, setMyRoles] = useState(null);
  useEffect(() => {
    if (!isCohost || !isCohostApiConfigured()) return;
    myCohostRoles(event.id).then((r) => { if (r && r.ok && r.roles) setMyRoles(r.roles); });
  }, [event.id, isCohost]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!isCohostApiConfigured()) return neuIsOn() && !isCohost ? <NeuCohostsIntro signedIn={signedIn} configured={false} onSignIn={onSignIn} /> : null;
  if (neuIsOn() && !signedIn && !isCohost) return <NeuCohostsIntro signedIn={false} configured onSignIn={onSignIn} />;

  if (isCohost) {
    return (
      <div data-cohosts data-role="cohost">
        <Headline h={cohostsHeadline({ isCohost: true })} />
        <p className="grounding" style={{ margin: '2px 0 var(--sp-3)' }}>
          You’re co-hosting this event. You can see and change the plan; only the host can invite others or delete the event.
        </p>
        {myRoles && (
          <ul className="split-people" data-cohost-my-roles style={{ margin: '0 0 var(--sp-3)' }}>
            {COHOST_ROLES.map((r) => (
              <li key={r.key} data-role-key={r.key} data-allowed={myRoles[r.key] ? 'yes' : 'no'}>
                <span>{r.label}<span className="fam-sub"> · {myRoles[r.key] ? 'You can' : 'The host keeps this'}</span></span>
              </li>
            ))}
          </ul>
        )}
        {confirm === 'leave' ? (
          <div className="actions-row">
            <button className="mini danger" data-cohost-leave disabled={busy === 'leave'} onClick={async () => {
              setBusy('leave');
              const r = await leaveCohostedEvent(event.id);
              setBusy(''); setConfirm('');
              if (r.ok) { onLine('You’ve left this event.'); onLeft && onLeft(); } else setErr('That didn’t go through. Try again.');
            }}>Leave it</button>
            <button className="mini" onClick={() => setConfirm('')}>Stay</button>
          </div>
        ) : <button className="mini" onClick={() => setConfirm('leave')}>Leave this event</button>}
        {err && <p className="grounding" role="alert" style={{ margin: 'var(--sp-2) 0 0', color: 'var(--danger)' }}>{err}</p>}
      </div>
    );
  }

  const send = async () => {
    // lib/contactFormat: a typo is named under the field (it shows as she
    // leaves it, and pressing Invite leaves it), and nothing is sent.
    const v = cleanEmail(email);
    if (!v || emailProblem(v)) return;
    setBusy('invite'); setErr(''); setWarn('');
    const r = await inviteCohost(event.id, v);
    setBusy('');
    if (!r.ok) { setErr(r.status === 404 || r.status === 403 || r.status === 422 || r.status === 429 || r.status === 503 ? r.reason : 'The invite didn’t go through. Try again.'); return; }
    setEmail('');
    setState({ cohosts: r.cohosts || [] });
    if (!r.already_invited) { try { trackEvent(ANALYTICS.COHOST_INVITED, { emailed: !!r.emailed }); } catch (_e) { /* counter only */ } }
    // A half-success stays on screen (attention audit 11/18/2026): the invite
    // exists but the email did not go, and the host has to tell them.
    if (!r.already_invited && !r.emailed) setWarn(`Invited, but the invite email didn’t go out — tell ${v.toLowerCase()} to sign in with that email.`);
    if (r.emailed && !r.already_invited) setSentTo(v.toLowerCase());
    onLine(r.already_invited ? 'They’re already invited.'
      : r.emailed ? `Invite sent to ${v.toLowerCase()}.`
        : `Invited — tell ${v.toLowerCase()} to sign in with that email. (The invite email didn’t go out.)`);
  };
  const setRole = async (c, key, value) => {
    setBusy(c.id + ':' + key); setErr('');
    const r = await setCohostRoles(event.id, c.id, { [key]: value });
    setBusy('');
    if (!r.ok) { setErr(r.reason && r.status && r.status !== 0 ? r.reason : 'That didn’t go through. Try again.'); return; }
    setState((st) => (st && st.cohosts ? { cohosts: st.cohosts.map((x) => (x.id === c.id ? { ...x, ...r.cohost } : x)) } : st));
    const role = COHOST_ROLES.find((x) => x.key === key);
    onLine(`${c.email}: ${role.label.toLowerCase()} — ${value ? 'co-hosts too' : 'only you'}.`);
  };
  const remove = async (c) => {
    setBusy(c.id); setErr('');
    const r = await removeCohost(event.id, c.id);
    setBusy(''); setConfirm('');
    if (r.ok) { onLine(`${c.email} can’t open this event anymore.`); load(); } else setErr('That didn’t go through. Try again.');
  };

  const neu = neuIsOn();
  return (
    <div data-cohosts data-role="host" className={neu ? 'neu-cohost-host' : undefined}>
      <Headline h={cohostsHeadline({ cohosts: state && state.cohosts ? state.cohosts : null })} />
      <p className="grounding" style={{ margin: '2px 0 var(--sp-3)' }}>
        Invite someone to plan this event with you. When they sign in with that email, they can see and change this plan — not your other events, and they can’t delete it or invite others.
      </p>
      {!signedIn ? (
        <>
          <p className="grounding" data-cohosts-signed-out style={{ margin: '0 0 var(--sp-2)' }}>Sign in and keep this plan first — co-hosts join the saved plan.</p>
          {onSignIn && <div className="actions-row"><button className="mini" data-signin-from-sheet onClick={onSignIn}>Sign in</button></div>}
        </>
      ) : (
        <>
          <div className="actions-row" style={{ alignItems: 'center', flexWrap: 'wrap' }}>
            <span style={{ display: 'flex', flexDirection: 'column', gap: 4, flex: '0 1 260px' }}>
              <ContactInput kind="email" label="Co-host’s email" className="field" style={{ maxWidth: 260, fontSize: 'var(--t-input)' }}
                autoComplete="off" placeholder="Their email" value={email} onWrite={setEmail} problemClassName="grounding warn-note"
                onKeyDown={(e) => { if (e.key === 'Enter') { e.currentTarget.blur(); send(); } }} />
            </span>
            <button className="mini" data-cohost-invite {...whyOff('why-cohost-invite', !email.trim() || busy === 'invite', busy === 'invite' ? 'Sending the invite.' : 'Type their email first.')} onClick={send}>{busy === 'invite' ? 'Inviting…' : 'Invite'}</button>
            <WhyOff id="why-cohost-invite" off={!email.trim() && busy !== 'invite'}>Type their email first.</WhyOff>
          </div>
          {busy === 'invite' && <BusyLine>Inviting {email.trim()}, and emailing them the link…</BusyLine>}
          {err && <p className="grounding" role="alert" style={{ margin: 'var(--sp-2) 0 0', color: 'var(--danger)' }}>{err}</p>}
          {neu && sentTo && !warn && <p className="neu-co-sent" role="status" data-cohost-sent>Invite sent to {sentTo}.</p>}
          {warn && <p className="grounding warn-note" role="status" data-cohost-warn style={{ margin: 'var(--sp-2) 0 0' }}>{warn}</p>}
          {state === undefined ? <p className="grounding" style={{ margin: 'var(--sp-3) 0 0' }}>Loading co-hosts…</p>
            : state.error ? <p className="grounding" style={{ margin: 'var(--sp-3) 0 0' }}>{state.error === 'unavailable' ? 'Co-hosts didn’t load. Check your connection.' : state.error}</p>
              : state.cohosts.length > 0 && (
                <ul className="split-people" data-cohost-list style={{ marginTop: 'var(--sp-3)' }}>
                  {state.cohosts.map((c) => (
                    <li key={c.id} data-status={c.status} style={c.roles ? { flexWrap: 'wrap' } : undefined}>
                      {neu && <i className="neu-co-ava" aria-hidden="true">{(c.email[0] || '?').toUpperCase()}</i>}
                      <span>{c.email}<span className="fam-sub"> · {c.status === 'joined' ? 'Joined' : 'Invited — not signed in yet'}</span></span>
                      {confirm === c.id && neuIsOn() ? (
                        // THE DEPTH LOOK (canvas OM2): removing a co-host is a hold, because they lose the plan at once.
                        <span className="actions-row" data-neu-cohost-remove style={{ flexBasis: '100%', flexDirection: 'column', alignItems: 'stretch' }}>
                          <HoldToConfirm label={'Hold to remove ' + (c.email.split('@')[0] || 'them')} hint="They lose this plan at once — so removing is a hold." onConfirm={() => remove(c)} />
                          <button className="mini" onClick={() => setConfirm('')}>Keep</button>
                        </span>
                      ) : confirm === c.id ? (
                        <span className="actions-row">
                          <button className="mini danger" disabled={busy === c.id} onClick={() => remove(c)}>Remove</button>
                          <button className="mini" onClick={() => setConfirm('')}>Keep</button>
                        </span>
                      ) : <button className="mini" aria-label={`Remove ${c.email}`} onClick={() => setConfirm(c.id)}>Remove</button>}
                      {c.roles && <div style={{ flexBasis: '100%' }}><RoleSwitches roles={c.roles} busy={String(busy).startsWith(c.id + ':')} onSet={(k, v) => setRole(c, k, v)} /></div>}
                    </li>
                  ))}
                </ul>
              )}
          {neu && state && state.cohosts && state.cohosts.length > 0 && <p className="neu-co-fine" data-cohost-fine>Remove is a hold: they lose the plan at once.</p>}
        </>
      )}
    </div>
  );
}
