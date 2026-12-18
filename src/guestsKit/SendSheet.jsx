// SEND THE INVITE (owner, 11/25/2026: "Use the hostv2 sign-in for
// sending in hostv4"). The send sheet of the feature map, built on the shared
// send steps:
//   - the account: the session hostv2 signed in (same origin); signed out, it
//     says so and opens the current app to sign in;
//   - the reply link, checked before anything goes out (lib/inviteSend);
//   - who gets what (lib/inviteBatch): email to everyone with an address, then
//     texts one at a time for those with only a phone; or one guest at a time;
//   - "I sent it another way", a record only.
// A TEXT COUNTS WHEN SHE MARKS IT SENT (renders frames r2-7 and r2-7b;
// coordinator ruling 12/4/2026): opening the messages app records nothing.
// The texts are a list she swipes (TextQueue: right Sent, left Skip, or tap a
// name); a guest one at a time is texted, then "Mark sent". Each mark has Undo,
// back through the same edit (invitesReachedEdit's undo).
// Every send is recorded on the plan through the same edits hostv2 saves.
// THE INVITE PICTURE (owner report, Galaxy S25 + Gmail, 12/8/2026): the email
// leads with a picture of her chosen invite style, which the shell draws and
// uploads (kitHost `inviteCard`, hostv2 inviteCardSend, ONE source with the old
// shell's list sheet) and each email names by its version. It is made when the
// sheet opens, so she knows before she sends. If it can't be made the sheet says
// so and why (lib/invitePicture), holds the send, and offers the picture again
// or the plain card the server builds as its fallback. Never a silent plain card.
import { useEffect, useRef, useState } from 'react';
import { guestContactEdit } from '@app/lib/guestEdits';
import { lateInvite } from '@app/lib/guestRows';
import { lateRecipients } from '@app/lib/invitesOut';
import { isCommApiConfigured } from '@app/lib/commApi';
import { PICTURE_WORDS, pictureFailureLine } from '@app/lib/invitePicture';
import { emailInviteTo, invitesReachedEdit, inviteSentFields, isRetryable } from '@app/lib/inviteSend';
import { useSendReady, useGuestLinks, NotReady } from './sendKit.jsx';
import { useKitHost } from './kitHost.js';
import { inviteRecipients, inviteContacts, sendInviteEmails, smsHref, inviteSubjectAndBody, sendFailedLine, reachReason, mergeRun, invitedRowLine } from '@app/lib/inviteBatch';
import { guestToldMap } from '@app/lib/guestTold';
import { withLink, textMessageBody, sentSnapshot } from '@app/lib/inviteMessageDraft';
import { recordHandoff } from '@app/lib/sendLedger';
import { readyToSend } from '@app/lib/sendGate';
import Sheet from './Sheet.jsx';
import TextQueue from './TextQueue.jsx';
import { trackInviteSent } from '@app/lib/flowAnalytics';

const plural = (n, one, many) => n + ' ' + (n === 1 ? one : many);
const names = (xs) => xs.map((g) => g.name || 'A guest').join(', ');
// One guest's email or phone, saved when she leaves the field or presses Enter.
function ReachField({ g, onSave }) {
  const [v, setV] = useState('');
  const [kept, setKept] = useState('');
  const name = g.name || 'this guest';
  const done = () => { if (v.trim() && v !== kept) { setKept(v); onSave(v); } };
  return (
    <input className="gk-field" type="text" inputMode="email" autoComplete="off" data-reach-field={g.id}
      aria-label={'Email or phone for ' + name} placeholder={'Email or phone for ' + name.split(/\s+/)[0]}
      value={v} onChange={(e) => setV(e.target.value)} onBlur={done}
      onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); done(); } }} />
  );
}

export default function SendSheet({ ev, draft, subject, voice, hostName, save, onDone, title = 'Send the invite' }) {
  const { acct, link, ready, check, recheck } = useSendReady(ev);
  const host = useKitHost();
  // The invitation picture: idle | making | ok | failed | plain (she chose the plain card).
  const [pic, setPic] = useState({ s: 'idle', error: '' });
  const picP = useRef(null);
  const cardVersion = useRef(undefined);
  const plainRef = useRef(false);       // she chose the plain card (a state would be stale inside the send that follows)
  const makePicture = () => {
    if (!host || !host.inviteCard) return Promise.resolve({ skip: true });
    plainRef.current = false;
    setPic({ s: 'making', error: '' });
    const p = Promise.resolve().then(() => host.inviteCard(ev)).catch((e) => ({ ok: false, error: pictureFailureLine(e) })).then((out) => {
      if (out && out.ok && out.version) { cardVersion.current = out.version; setPic({ s: 'ok', error: '' }); return { ok: true }; }
      cardVersion.current = undefined;
      setPic({ s: 'failed', error: (out && out.error) || pictureFailureLine(null) });
      return { ok: false };
    });
    picP.current = p;
    return p;
  };
  // Before any send: the picture (waited for if it is still being made). False holds the send.
  const pictureStep = async () => {
    if (plainRef.current) { cardVersion.current = undefined; return true; }
    if (!host || !host.inviteCard) return true;
    const out = picP.current && pic.s !== 'failed' ? await picP.current : await makePicture();
    return !!(out && (out.ok || out.skip));
  };
  // Who it goes to is fixed when the sheet opens, so the labels hold still as each send is recorded.
  // When the page said "Invite N new guests" (lateInvite), it goes to those guests only: the one list lateRecipients reads
  // (a link-shared plan has no records, so the whole list would otherwise be "not invited yet").
  const [base] = useState(() => (lateInvite(ev) && lateRecipients(ev)) || inviteRecipients(ev.guests, guestToldMap(ev)));
  // CONTACT COMES WITH THE NAME (owner, 12/5/2026): a guest she can't reach yet
  // takes an email or phone right here. Those she fills are read again from the
  // plan, so each joins the email or text list without leaving the sheet.
  const [filled, setFilled] = useState([]);
  const extra = filled.length ? inviteRecipients((ev.guests || []).filter((g) => g && filled.includes(g.id)), guestToldMap(ev)) : null;
  const r = !extra ? base : {
    ...base,
    email: [...base.email, ...extra.email], text: [...base.text, ...extra.text], unreachable: [...base.unreachable, ...extra.unreachable],
    noContact: [...base.noContact.filter((g) => !filled.includes(g.id)), ...extra.noContact],
  };
  const fillContact = (g, typed) => {
    const i = (ev.guests || []).findIndex((x) => x && x.id === g.id);
    const ed = i < 0 ? null : guestContactEdit(ev, i, typed);
    if (!ed) return;
    save(ed);
    setFilled((f) => (f.includes(g.id) ? f : [...f, g.id]));
  };
  const [step, setStep] = useState('idle'); // idle | sending | done
  const [progress, setProgress] = useState([0, 0]);
  const [result, setResult] = useState(null);
  const [texting, setTexting] = useState(false);
  // The last text she marked sent, for its Undo line: { name, undo }.
  const [marked, setMarked] = useState(null);
  const [oneOpen, setOneOpen] = useState(false);
  const [oneState, setOneState] = useState({});
  // One-guest rows whose Text she opened: each then offers "Mark sent".
  const [opened, setOpened] = useState({});
  // Why nothing went out when the plan is not in the account yet (lib/sendGate).
  const [gateErr, setGateErr] = useState(null);
  const [copied, setCopied] = useState(false);
  // Each texted guest's own reply link (owner GO, 12/5/2026), asked once.
  const own = useGuestLinks(ev, ev.guests, link, ready);


  const full = withLink(draft, link.url);
  const email = inviteSubjectAndBody(full, subject);
  const textBody = textMessageBody(full, subject);
  const canEmail = isCommApiConfigured() && acct.state === 'in';
  const reached = (list, via) => {
    const at = new Date().toISOString();
    save(invitesReachedEdit(ev, list, via, at, sentSnapshot({ subject: email.subject, body: email.body, voice, at })));
    trackInviteSent(via, list.length);   // counted as the shell counts it; Undo counts it back
  };
  // Sent, by her mark: the record and its Undo, through one edit.
  const markSent = (g) => {
    const at = new Date().toISOString();
    const ed = invitesReachedEdit(ev, [g], 'text', at, sentSnapshot({ subject: email.subject, body: email.body, voice, at }));
    save(ed);
    trackInviteSent('text', 1);
    setMarked({ id: g.id, name: g.name || 'This guest', undo: ed.undo });
  };
  const undoMark = () => { if (!marked) return; save({ patch: marked.undo(ev), msg: null }); setMarked(null); };
  const textedLive = (g) => {
    const live = (ev.guests || []).find((x) => x && x.id === g.id);
    return !!live && String(live.invitedVia || '').split('+').includes('text');
  };
  const sendOne = (g) => emailInviteTo(ev, g, { subject: email.subject, body: email.body, hostName, replyTo: acct.email, cardVersion: cardVersion.current });
  // Made when the sheet is ready to email, so a failure is said before she presses Send.
  useEffect(() => { if (ready && canEmail && r.email.length > 0 && pic.s === 'idle') makePicture(); }, [ready, canEmail, r.email.length]); // eslint-disable-line react-hooks/exhaustive-deps
  const retryPicture = () => { makePicture(); };
  const choosePlain = () => { cardVersion.current = undefined; plainRef.current = true; setPic({ s: 'plain', error: '' }); };

  // THE SAVE COMES FIRST (owner report, 12/2/2026): the server emails only an
  // address in its saved copy of the plan, so a guest edited a moment ago is
  // waited for, and a plan that is not in the account stops the send in words.
  const gateOpen = async () => {
    setGateErr(null);
    const g = await readyToSend(ev, { signedIn: acct.state === 'in' });
    if (!g.ok) setGateErr(g.message);
    return g.ok;
  };
  const run = async () => {
    if (!ready) return;
    setStep('saving');
    if (!(await gateOpen())) { setStep('idle'); return; }
    if (!(await pictureStep())) { setStep('idle'); return; }
    setStep('sending'); setProgress([0, r.email.length]);
    const out = await sendInviteEmails(r.email, sendOne, (n, total) => setProgress([n, total]));
    if (out.sent.length) reached(out.sent, 'email');
    setResult(out); setStep('done');
  };
  // TRY AGAIN, FOR THE ONES THAT CAN PASS (audit F-11): only the guests whose
  // refusal a second try can fix go again; the rest keep their reason.
  const retryList = step === 'done' && result ? result.failed.filter(isRetryable) : [];
  const retry = async () => {
    const list = retryList;
    setStep('saving');
    if (!(await gateOpen())) { setStep('done'); return; }
    if (!(await pictureStep())) { setStep('done'); return; }
    setStep('sending'); setProgress([0, list.length]);
    const out = await sendInviteEmails(list, sendOne, (n, total) => setProgress([n, total]));
    if (out.sent.length) reached(out.sent, 'email');
    setResult((p) => mergeRun(p, out)); setStep('done');
  };
  const emailOne = async (g) => {
    setOneState((m) => ({ ...m, [g.id]: 'sending' }));
    if (!(await gateOpen())) { setOneState((m) => ({ ...m, [g.id]: undefined })); return; }
    if (!(await pictureStep())) { setOneState((m) => ({ ...m, [g.id]: undefined })); return; }
    let out; try { out = await sendOne(g); } catch { out = { ok: false, error: 'request failed' }; }
    if (out && out.ok) reached([g], 'email');
    setOneState((m) => ({ ...m, [g.id]: out && out.ok ? 'sent' : out && out.capped ? 'This event has sent its email for today.' : 'Didn’t go out — ' + ((out && out.error) || 'not sent') + '.' }));
  };
  const anotherWay = () => {
    const at = new Date().toISOString();
    const led = recordHandoff(ev.sendLedger, 'Your invite', 'other', at, { kind: 'guests' });
    const snap = sentSnapshot({ subject: email.subject, body: email.body, voice, at });
    save({ patch: { sendLedger: led, ...inviteSentFields(ev, 'other', snap, at) }, msg: 'Noted — the plan remembers this went out.' });
    onDone();
  };

  // A GUEST WITH NO WAY TO REACH (owner report, 12/2/2026): named, with the two
  // next steps. Copying the invite is not a send, so nothing is recorded.
  const copyFor = async () => {
    try { await navigator.clipboard.writeText(textBody); setCopied(true); } catch { setCopied(false); }
  };
  const none = r.noContact || [];
  const noneLine = none.length === 1
    ? (none[0].name || 'One guest') + ' has no email or phone yet.'
    : names(none) + ' have no email or phone yet.';
  const rows = inviteContacts(ev.guests);
  // THE ONE LIT BUTTON is the step she is on: the emails, else the texts, else the text queue.
  const emailLit = canEmail && ready && r.email.length > 0 && step === 'idle';
  const picFailed = pic.s === 'failed';
  const retryLit = retryList.length > 0;
  const textsLit = ready && r.text.length > 0 && !texting && step !== 'sending' && !emailLit && !retryLit;

  const gate = <NotReady acct={acct} link={link} check={check} recheck={recheck} />;
  let body;
  // Signed out, "I already sent it another way" still records it (owner,
  // 11/29/2026: "Yes, allow it"), so her path goes on to Replies and The count;
  // replies come back once she signs in.
  if (!ready) body = (<>{gate}<button className="link" data-another-way onClick={anotherWay}>I already sent it another way</button></>);
  else body = (<>
    {r.email.length > 0 && <div className="who" data-who="email"><b>Email · {plural(r.email.length, 'guest', 'guests')}</b><span>{names(r.email)}</span></div>}
    {r.text.length > 0 && <div className="who" data-who="text"><b>Text · {r.text.length}, one at a time</b><span>{names(r.text)}</span></div>}
    {!r.email.length && !r.text.length && <p className="fine">Everyone on your list who can be reached is invited.</p>}
    {r.alreadyInvited > 0 && <p className="fine">{plural(r.alreadyInvited, 'guest is', 'guests are')} already invited.</p>}
    {none.length > 0 && <div className="who" data-who="none"><b>Can’t reach yet · {none.length}</b><span>{names(none)}</span></div>}
    {none.length > 0 && (<div data-no-contact>
      <p className="fine warn">{noneLine} Add an email or phone here, or copy the invite and send it yourself.</p>
      {none.map((g) => <ReachField key={g.id} g={g} onSave={(v) => fillContact(g, v)} />)}
      <button className="link" data-copy-for onClick={copyFor}>{copied ? 'Copied. Paste it into a message to ' + (none.length === 1 ? (none[0].name || 'them') : 'them') + '.' : 'Copy the invite' + (none.length === 1 && none[0].name ? ' for ' + none[0].name : '')}</button>
    </div>)}
    {r.unreachable.length > 0 && <p className="fine warn">{names(r.unreachable)}: the address doesn’t look right — fix it in Guests.</p>}
    {emailLit && <p className="fine">Each guest gets their own email. Nobody sees anyone else’s address, and replies come to you.</p>}
    {gateErr && <p className="done warnline" role="status" data-send-gate>{gateErr}</p>}
    {/* ONE SEND BUTTON, ONE NODE (CI: 14 shards lost the tap). The picture builds
        while the sheet is open, and this button used to move under the "making"
        line and then be swapped for a different button when the picture failed, so
        a real tap in that window landed on nothing. Now the button is the same
        element in the same place in every picture state (only its words, its data
        attribute and its action change), and the picture's lines sit BELOW it, so
        nothing above it appears or goes. A tap while the picture builds is not lost:
        run() saves first, then waits for the picture (pictureStep). */}
    {emailLit && (
      <button
        className="primary"
        {...(picFailed ? { 'data-send-plain': true } : { 'data-send-email': true })}
        onClick={picFailed ? async () => { choosePlain(); await run(); } : run}
      >{picFailed ? PICTURE_WORDS.sendPlain + ' · ' + r.email.length : (gateErr ? 'Send again' : 'Send to ' + r.email.length + ' by email')}</button>
    )}
    {pic.s === 'making' && <p className="fine" role="status" data-picture-making>{PICTURE_WORDS.making}</p>}
    {picFailed && (
      <div className="done warnline" role="alert" data-picture-failed>
        <p><b>{PICTURE_WORDS.head}</b> {pic.error} {PICTURE_WORDS.plain}</p>
        <button className="link" data-picture-retry onClick={retryPicture}>{PICTURE_WORDS.retry}</button>
      </div>
    )}
    {step === 'saving' && <p className="fine" role="status">Saving your latest changes first…</p>}
    {step === 'sending' && <p className="fine" role="status">Sending {progress[0]} of {progress[1]}…</p>}
    {step === 'done' && result && (
      <p className={'done' + (result.failed.length || result.capped || !result.sent.length ? ' warnline' : '')} role="status" data-send-result>
        {result.sent.length ? 'Emailed ' + plural(result.sent.length, 'guest', 'guests') + '.' : 'No email went out.'}
        {result.sent.length && !cardVersion.current && host && host.inviteCard ? ' They got the plain card, without your invitation picture.' : ''}
        {result.failed.length ? ' ' + sendFailedLine(result.failed) : ''}
        {result.capped ? ' This event has sent its email for today. The other ' + result.notTried.length + ' can go tomorrow.' : ''}
      </p>
    )}
    {retryLit && <button className="primary" data-send-retry onClick={retry}>{'Try again for ' + (retryList.length === 1 ? (retryList[0].name || '1 guest') : retryList.length + ' guests')}</button>}
    {textsLit && <button className="primary" data-send-texts onClick={() => setTexting(true)}>{r.email.length && canEmail ? 'Then text the other ' + r.text.length : 'Text ' + plural(r.text.length, 'guest', 'guests') + ', one at a time'}</button>}
    {texting && <TextQueue list={r.text} body={textBody} own={own} isSent={textedLive} onSent={markSent} />}
    {marked && (
      <p className="done" role="status" data-text-marked>{marked.name} marked sent by you. <button className="link" data-undo-sent onClick={undoMark}>Undo</button></p>
    )}
    <button className="link" aria-expanded={oneOpen} onClick={() => setOneOpen((o) => !o)}>{oneOpen ? 'Hide the guest list' : 'Send to one guest at a time'}</button>
    {oneOpen && (
      <div className="grp" data-one>
        {rows.map((g) => {
          const st = oneState[g.id];
          // One reason per guest who can't be sent to from here (audit F-08).
          const why = reachReason(g, { canEmail });
          return (
            <div className="row one" key={g.id}>
              <span className="nm">{g.name || 'A guest'}<small>{st === 'sent' ? 'Emailed just now.' : st && st !== 'sending' ? st : invitedRowLine(g) || why || 'Not invited yet'}</small></span>
              {g.email && canEmail && <button className="link" disabled={st === 'sending' || st === 'sent'} onClick={() => emailOne(g)}>{st === 'sending' ? 'Sending…' : 'Email'}</button>}
              {g.phone && <a className="link" data-one-text href={smsHref(g, textBody, own)} onClick={() => setOpened((m) => ({ ...m, [g.id]: true }))}>Text</a>}
              {g.phone && opened[g.id] && !textedLive(g) && <button className="link" data-one-mark-sent onClick={() => markSent(g)}>Mark sent</button>}
            </div>
          );
        })}
      </div>
    )}
    <button className="link" data-another-way onClick={anotherWay}>I already sent it another way</button>
  </>);

  return (
    // ONE NAME FOR THE ACT (audit F-10, 12/3/2026): opened from "Invite 4 new
    // guests", the sheet is titled the same; the first send keeps its title.
    <Sheet label={title} onDone={onDone}>
      <div className="grabber" aria-hidden="true" />
      <div className="sheethead"><h2>{title}</h2><button className="link" onClick={onDone}>Done</button></div>
      <div className="sendbody">{body}</div>
    </Sheet>
  );
}
