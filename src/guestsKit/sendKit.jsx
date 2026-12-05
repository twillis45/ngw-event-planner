// What every hostv4 sheet that sends needs before anything leaves the device
// (owner, 11/25/2026: "Use the hostv2 sign-in for sending in hostv4"): the
// account hostv2 signed in (read, never signed in or out here) and the plan's
// reply link, checked (lib/inviteSend). Used by the invite and the nudge.
import { useEffect, useState } from 'react';
import { supabase, isSupabaseConfigured } from '@app/lib/supabaseClient';
import { RenewalUnreachable } from '@app/lib/renewalUnreachable';
import { replyLinkFor } from '@app/lib/inviteSend';
import { commApi, isCommApiConfigured } from '@app/lib/commApi';
import { rsvpCodeOf } from '@app/lib/inviteBatch';
import { useKitHost } from './kitHost.js';

// hostv4's own words (no host to sign in with): it can only point to the
// current app. Inside hostv2 the kit uses linkWhy's host words (audit F-13).
export const LINK_WHY = {
  unpublished: 'Your plan isn’t saved to your account yet. Open it once in the current app, signed in, and it saves.',
  'not-configured': 'Replies aren’t switched on for this app.',
  unavailable: 'We couldn’t reach your reply page. Check your connection and try again.',
};
// Why the reply link isn't ready, in the host's words. Inside hostv2 (a host
// that can open its own sign-in) the unsaved plan asks her to sign in here,
// in her words: what to do, and that her plan comes with her (audit F-13).
export const linkWhy = (reason, host) => (reason === 'unpublished' && host && host.openSignIn
  ? 'Sign in to send it. Your plan comes with you.'
  : (LINK_WHY[reason] || LINK_WHY.unavailable));

export const ACCT_UNREACHABLE = 'Check your connection and try again.';

export function readProfile() { try { return JSON.parse(window.localStorage.getItem('ngw-profile')) || null; } catch { return null; } }

// The account couldn't be reached to renew the sign-in (live check of .6,
// 12/4/2026: the sheet sat on "Checking your account…" for good). The device
// is still signed in, so it is never "Sign in"; it says so and asks again.
const isUnreachable = (e) => Boolean(e) && (e instanceof RenewalUnreachable || e.name === 'RenewalUnreachable');

/** { acct: { state: 'checking'|'in'|'out'|'unreachable', email }, link: { state, url, reason }, ready, check, recheck }. */
export function useSendReady(ev) {
  const [acct, setAcct] = useState({ state: 'checking', email: '' });
  const [link, setLink] = useState({ state: 'idle', url: '', reason: null });
  const [asked, setAsked] = useState(0);
  useEffect(() => {
    let live = true;
    if (!isSupabaseConfigured() || !supabase) { setAcct({ state: 'out', email: '' }); return undefined; }
    setAcct({ state: 'checking', email: '' });
    supabase.auth.getSession().then(({ data, error }) => {
      const s = data && data.session;
      if (!live) return;
      if (isUnreachable(error)) setAcct({ state: 'unreachable', email: (s && s.user && s.user.email) || '' });
      else setAcct(s ? { state: 'in', email: (s.user && s.user.email) || '' } : { state: 'out', email: '' });
    }).catch((e) => { if (live) setAcct({ state: isUnreachable(e) ? 'unreachable' : 'out', email: '' }); });
    return () => { live = false; };
  }, [asked]);
  const recheck = () => setAsked((n) => n + 1);
  const check = () => {
    setLink({ state: 'checking', url: '', reason: null });
    replyLinkFor(ev).then((x) => setLink({ state: x.url ? 'ready' : 'missing', url: x.url, reason: x.reason }))
      .catch(() => setLink({ state: 'missing', url: '', reason: 'unavailable' }));
  };
  useEffect(() => { if (acct.state === 'in') check(); }, [acct.state]); // eslint-disable-line react-hooks/exhaustive-deps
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
  if (link.state !== 'ready') return (<>
    <p className="qhelp" role="alert" data-link-missing><b>Your reply link isn’t ready.</b> {linkWhy(link.reason, host)} Nothing can go out without it.</p>
    {link.reason === 'unpublished' ? (host && host.openSignIn ? <button className="primary" onClick={host.openSignIn}>Sign in</button> : <a className="primary" href="../hostv2/">Open it in the current app</a>) : <button className="primary" onClick={check}>Try again</button>}
  </>);
  return null;
}
