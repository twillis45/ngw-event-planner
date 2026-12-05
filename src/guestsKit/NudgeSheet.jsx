// hostv4 NUDGE THE ONES WHO HAVEN'T REPLIED (owner, 11/25/2026: "start the
// nudge and lock count flow"). The feature map's nudge sheet, on the same
// steps hostv2 nudges with:
//   - who: everyone whose invite went out, has not replied and was not nudged
//     in the last 3 days (lib/replyNudge nudgeRecipients);
//   - the words: the RSVP nudge (draftRsvpChase) with the checked reply link;
//   - email, then texts one at a time; each nudge recorded on the guest
//     (lib/inviteSend nudgedEdit), never as a delivery claim.
//   - A TEXT COUNTS WHEN SHE MARKS IT SENT (coordinator ruling, 12/4/2026):
//     the texts are TextQueue's list. Text opens messages and records nothing;
//     a swipe right (or a tap on the name, then Sent) records it, with Undo
//     through the same nudgedEdit; Skip saves nothing.
// Nobody waiting who can be reached: it says so (the map's no-contact case).
import { useMemo, useState } from 'react';
import { isCommApiConfigured } from '@app/lib/commApi';
import { emailNudgeTo, nudgedEdit, isRetryable } from '@app/lib/inviteSend';
import { sendInviteEmails, inviteSubjectAndBody, sendFailedLine, mergeRun } from '@app/lib/inviteBatch';
import { nudgeRecipients, nudgeCount, nudgeTextBody, NUDGE_GAP_DAYS, linkEmailOnlyLine } from '@app/lib/replyNudge';
import { nudgeLabel } from '@app/lib/guestTally';
import { draftRsvpChase } from '@app/lib/doItForMe';
import { plainText } from '@app/lib/inviteMessageDraft';
import { useSendReady, useGuestLinks, NotReady, readProfile } from './sendKit.jsx';
import Sheet from './Sheet.jsx';
import TextQueue from './TextQueue.jsx';
import { trackNudgeRun, trackNudgeText } from '@app/lib/flowAnalytics';

const plural = (n, one, many) => n + ' ' + (n === 1 ? one : many);

export default function NudgeSheet({ ev, save, onDone, only = null }) {
  const { acct, link, ready, check, recheck } = useSendReady(ev);
  const profile = useMemo(readProfile, []);
  // Who it goes to is fixed when the sheet opens, as hostv2's is.
  const [r] = useState(() => nudgeRecipients(ev, undefined, only != null ? { only } : undefined));
  // One guest the host chose (the guest sheet): her name heads it.
  const oneName = only != null ? String(((ev.guests || []).find((g) => g && g.id === only) || {}).name || '').trim() : '';
  const [step, setStep] = useState('idle'); // idle | sending | done
  const [progress, setProgress] = useState([0, 0]);
  const [result, setResult] = useState(null);
  const [texting, setTexting] = useState(false);
  // Each text she marked sent: guest id → the time it was recorded.
  const [sentAt, setSentAt] = useState({});
  // The last one, for its Undo line: { name, undo }.
  const [marked, setMarked] = useState(null);
  const n = nudgeCount(r);
  // Each texted guest's own reply link (owner GO, 12/5/2026), asked once.
  const own = useGuestLinks(ev, r.text, link, ready);
  // Shared-link guests with only an email: texts now, email later (owner, 12/3/2026).
  const linkOnly = linkEmailOnlyLine(r.linkEmailOnly);

  const draft = useMemo(() => { try { return draftRsvpChase(ev, profile, { rsvpUrl: link.url }); } catch { return { subject: '', body: '' }; } }, [ev, profile, link.url]);
  const subject = draft.subject || 'Can you make it?';
  const email = inviteSubjectAndBody(draft.body, subject);
  const textBody = plainText(nudgeTextBody(email.body));
  const canEmail = isCommApiConfigured() && acct.state === 'in';
  const reached = (list, via) => save(nudgedEdit(ev, list, via, new Date().toISOString()));
  const markSent = (g) => {
    const at = new Date().toISOString();
    const ed = nudgedEdit(ev, [g], 'text', at);
    save(ed);
    trackNudgeText();
    setSentAt((m) => ({ ...m, [g.id]: at }));
    setMarked({ name: g.name || 'This guest', undo: ed.undo });
  };
  const undoMark = () => { if (!marked) return; save({ patch: marked.undo(ev), msg: null }); setMarked(null); };
  const textedLive = (g) => {
    const live = (ev.guests || []).find((x) => x && x.id === g.id);
    return !!live && !!sentAt[g.id] && live.nudgedAt === sentAt[g.id];
  };
  const sendOne = (g) => emailNudgeTo(ev, g, { subject: email.subject, body: email.body, hostName: (profile && profile.name) || '', replyTo: acct.email });

  const run = async () => {
    setStep('sending'); setProgress([0, r.email.length]);
    const out = await sendInviteEmails(r.email, sendOne, (k, total) => setProgress([k, total]));
    if (out.sent.length) reached(out.sent, 'email');
    trackNudgeRun(out, r);   // once per run, as the shell counts it (lib/flowAnalytics)
    setResult(out); setStep('done');
  };
  // Try again, only for the guests a second try can reach (audit F-11).
  const retryList = step === 'done' && result ? result.failed.filter(isRetryable) : [];
  const retry = async () => {
    const list = retryList;
    setStep('sending'); setProgress([0, list.length]);
    const out = await sendInviteEmails(list, sendOne, (k, total) => setProgress([k, total]));
    if (out.sent.length) reached(out.sent, 'email');
    setResult((p) => mergeRun(p, out)); setStep('done');
  };
  const emailLit = canEmail && r.email.length > 0 && step === 'idle';

  let body;
  if (!n && step === 'idle') body = (<>
    <p className="qhelp" data-nobody>Everyone whose invite went out has replied{r.recentlyNudged ? ' or was nudged in the last ' + NUDGE_GAP_DAYS + ' days' : ''}.</p>
    {r.unreachable.length > 0 && <p className="fine warn" data-no-contact>{r.unreachable.map((g) => g.name || 'A guest').join(', ')}: no email or phone that works — fix it in Guests.</p>}
    {linkOnly && <p className="fine warn" data-link-email-only>{linkOnly}</p>}
  </>);
  else if (!ready) body = <NotReady acct={acct} link={link} check={check} recheck={recheck} />;
  else body = (<>
    <div className="msg" data-message>{email.body}</div>
    {r.email.length > 0 && <div className="who" data-who="email"><b>Email · {plural(r.email.length, 'guest', 'guests')}</b><span>{r.email.map((g) => g.name).join(', ')}</span></div>}
    {r.text.length > 0 && <div className="who" data-who="text"><b>Text · {r.text.length}, one at a time</b><span>{r.text.map((g) => g.name).join(', ')}</span></div>}
    {emailLit && <p className="fine">Each guest gets their own email. Nobody sees anyone else’s address, and replies come to you.</p>}
    {emailLit && <button className="primary" data-nudge-email onClick={run}>Email the nudge to {plural(r.email.length, 'guest', 'guests')}</button>}
    {step === 'sending' && <p className="fine" role="status">Emailing {progress[0]} of {progress[1]}…</p>}
    {step === 'done' && result && (
      <p className={'done' + (result.failed.length || result.capped || !result.sent.length ? ' warnline' : '')} role="status" data-nudge-result>
        {result.sent.length ? 'Emailed ' + plural(result.sent.length, 'guest', 'guests') + '.' : 'No email went out.'}
        {result.failed.length ? ' ' + sendFailedLine(result.failed) : ''}
        {result.capped ? ' This event has sent its email for today. The other ' + result.notTried.length + ' go tomorrow.' : ''}
      </p>
    )}
    {retryList.length > 0 && <button className="primary" data-nudge-retry onClick={retry}>{'Try again for ' + (retryList.length === 1 ? (retryList[0].name || '1 guest') : retryList.length + ' guests')}</button>}
    {r.text.length > 0 && !texting && step !== 'sending' && !emailLit && !retryList.length && <button className="primary" data-nudge-texts onClick={() => setTexting(true)}>Text the nudge to {plural(r.text.length, 'guest', 'guests')}, one at a time</button>}
    {texting && <TextQueue list={r.text} body={textBody} own={own} isSent={textedLive} onSent={markSent} what="nudge" pending="Not nudged yet" />}
    {marked && (
      <p className="done" role="status" data-text-marked>{marked.name} marked sent by you. <button className="link" data-undo-sent onClick={undoMark}>Undo</button></p>
    )}
    {(r.recentlyNudged > 0 || r.unreachable.length > 0) && (
      <p className="fine" data-skipped>
        {r.recentlyNudged > 0 ? 'Skipped ' + plural(r.recentlyNudged, 'guest', 'guests') + ' nudged in the last ' + NUDGE_GAP_DAYS + ' days. ' : ''}
        {r.unreachable.length > 0 ? r.unreachable.map((g) => g.name || 'A guest').join(', ') + ': no email or phone that works — fix it in Guests.' : ''}
      </p>
    )}
    {linkOnly && <p className="fine" data-link-email-only>{linkOnly}</p>}
  </>);

  return (
    <Sheet label="Nudge" onDone={onDone} data-nudge-only={only != null ? only : undefined}>
      <div className="grabber" aria-hidden="true" />
      <div className="sheethead"><h2>{oneName && n ? 'Nudge ' + oneName.split(/\s+/)[0] : n ? nudgeLabel(n) : 'Nobody to nudge'}</h2><button className="link" onClick={onDone}>Done</button></div>
      <div className="sendbody">{body}</div>
    </Sheet>
  );
}
