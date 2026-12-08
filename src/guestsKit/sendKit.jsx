// What every kit sheet that sends needs before anything leaves the device
// (owner, 11/25/2026: "Use the hostv2 sign-in for sending in hostv4"): the
// account hostv2 signed in (read, never signed in or out here) and the plan's
// reply link, checked (lib/inviteSend). Used by the invite and the nudge.
import { useEffect, useState } from 'react';
import { supabase, isSupabaseConfigured } from '@app/lib/supabaseClient';
import { RenewalUnreachable } from '@app/lib/renewalUnreachable';
import { replyLinkFor } from '@app/lib/inviteSend';
import { commApi, isCommApiConfigured } from '@app/lib/commApi';
import { rsvpCodeOf } from '@app/lib/inviteBatch';
import { flushPendingEvents } from '@app/lib/api/syncState';
import { useKitHost } from './kitHost.js';
import { linkNotReady, LINK_WHY } from './linkNotReady.js';

// The words and the action for a reply link that isn't ready are guestsKit/
// linkNotReady's, one chooser for every surface (owner's iPad, 12/8/2026).
export { LINK_WHY };
export const linkWhy = (reason, host, signedIn = false) => linkNotReady({ reason, signedIn, host }).why;

export const ACCT_UNREACHABLE = 'Check your connection and try again.';

export function readProfile() { try { return JSON.parse(window.localStorage.getItem('ngw-profile')) || null; } catch { return null; } }

// The account couldn't be reached to renew the sign-in (live check of .6,
// 12/4/2026: the sheet sat on "Checking your account…" for good). The device
// is still signed in, so it is never "Sign in"; it says so and asks again.
const isUnreachable = (e) => Boolean(e) && (e instanceof RenewalUnreachable || e.name === 'RenewalUnreachable');

/** The account hostv2 signed in, read (never signed in or out here): { state: 'in'|'out'|'unreachable', email }. */
export function readAcct() {
  if (!isSupabaseConfigured() || !supabase) return Promise.resolve({ state: 'out', email: '' });
  return supabase.auth.getSession().then(({ data, error }) => {
    const s = data && data.session;
    if (isUnreachable(error)) return { state: 'unreachable', email: (s && s.user && s.user.email) || '' };
    return s ? { state: 'in', email: (s.user && s.user.email) || '' } : { state: 'out', email: '' };
  }).catch((e) => ({ state: isUnreachable(e) ? 'unreachable' : 'out', email: '' }));
}

/** Ask the account to take this plan's waiting save, if any; never throws. "Try again" on an unpublished plan starts here. */
export const retryPlanSave = (ev) => Promise.resolve()
  .then(() => (ev && ev.id != null ? flushPendingEvents(undefined, { onlyId: ev.id }) : null))
  .catch(() => null);

/** { acct: { state: 'checking'|'in'|'out'|'unreachable', email }, link: { state, url, reason }, ready, check, recheck }. */
export function useSendReady(ev) {
  const [acct, setAcct] = useState({ state: 'checking', email: '' });
  const [link, setLink] = useState({ state: 'idle', url: '', reason: null });
  const [asked, setAsked] = useState(0);
  useEffect(() => {
    let live = true;
    setAcct({ state: 'checking', email: '' });
    readAcct().then((a) => { if (live) setAcct(a); });
    return () => { live = false; };
  }, [asked]);
  const recheck = () => setAsked((n) => n + 1);
  const run = (saveFirst) => {
    setLink({ state: 'checking', url: '', reason: null });
    (saveFirst ? retryPlanSave(ev) : Promise.resolve()).then(() => replyLinkFor(ev)).then((x) => setLink({ state: x.url ? 'ready' : 'missing', url: x.url, reason: x.reason }))
      .catch(() => setLink({ state: 'missing', url: '', reason: 'unavailable' }));
  };
  // Signed in and unpublished, "Try again" first asks the account to take this
  // plan's waiting save: that is the one thing that can change the answer.
  const check = () => run(acct.state === 'in' && link.reason === 'unpublished');
  useEffect(() => { if (acct.state === 'in') run(false); }, [acct.state]); // eslint-disable-line react-hooks/exhaustive-deps
  return { acct, link, ready: acct.state === 'in' && link.state === 'ready', check, recheck };
}

/**
 * HER OWN LINK IN HER TEXT (owner GO, 12/5/2026): once the sheet is ready, one
 * ask for the tokens of the guests it may text. { code, links: { guestId:
 * token } } for smsHref. While it is asked, or when it can't be had (signed
 * out, offline, before migration 036), links is empty and every text keeps
 * the shared link, as before: a text is never held up for it.
 */
export function useGuestLinks(ev, guests, link, ready) {
  const [own, setOwn] = useState({ code: '', links: {} });
  const ids = (guests || []).filter((g) => g && g.phone && g.id != null).map((g) => String(g.id));
  const key = ids.join(',');
  const url = (link && link.url) || '';
  useEffect(() => {
    let live = true;
    const code = rsvpCodeOf(url);
    if (!ready || !code || !ids.length || !ev || !ev.id || !isCommApiConfigured()) return undefined;
    commApi.guestLinks(ev.id, ids)
      .then((res) => { if (live) setOwn({ code, links: (res && res.links && typeof res.links === 'object') ? res.links : {} }); })
      .catch(() => { /* the shared link, as before */ });
    return () => { live = false; };
  }, [ready, url, key, ev && ev.id]); // eslint-disable-line react-hooks/exhaustive-deps
  return own;
}

/** What stands between her and sending, said plainly with its one way forward; null once ready. */
export function NotReady({ acct, link, check, recheck }) {
  const host = useKitHost();
  // A SAMPLE is never sent from, signed in or not: say so before asking for an
  // account it would not help (owner, 12/8/2026).
  if (host && host.sample) {
    const n = linkNotReady({ reason: 'unpublished', host });
    return <p className="qhelp" role="alert" data-link-missing data-sample-plan>{n.head && <b>{n.head} </b>}{n.why}</p>;
  }
  if (acct.state === 'checking') return <p className="fine" role="status">Checking your account…</p>;
  if (acct.state === 'unreachable') return (<>
    <p className="qhelp" role="alert" data-acct-unreachable><b>We couldn’t reach your account.</b> {ACCT_UNREACHABLE} Nothing can go out until it answers.</p>
    {recheck && <button className="primary" onClick={recheck}>Try again</button>}
  </>);
  if (acct.state === 'out') return host && host.openSignIn ? (<>
    <p className="qhelp">Sending uses your account, so replies come back to this plan.</p>
    <button className="primary" onClick={host.openSignIn}>Sign in</button>
  </>) : (<>
    <p className="qhelp">Sending uses your account, so replies come back to this plan. Sign in once in the current app, then come back here.</p>
    <a className="primary" href="../hostv2/">Sign in in the current app</a>
  </>);
  if (link.state === 'checking' || link.state === 'idle') return <p className="fine" role="status">Checking your reply link…</p>;
  if (link.state !== 'ready') {
    const n = linkNotReady({ reason: link.reason, signedIn: acct.state === 'in', host });
    return (<>
      <p className="qhelp" role="alert" data-link-missing>{n.head && <b>{n.head} </b>}{n.why} {n.tail}</p>
      {n.action === 'sign-in' && <button className="primary" onClick={host.openSignIn}>{n.label}</button>}
      {n.action === 'open-app' && <a className="primary" href="../hostv2/">{n.label}</a>}
      {n.action === 'try-again' && <button className="primary" onClick={check}>{n.label}</button>}
    </>);
  }
  return null;
}
