// UPDATES AND QUESTIONS (owner, 11/25/2026: "start the updates and
// questions flow"). Pushed from Guests. Steps 5a and 5b of G2c-2b (owner,
// 11/28/2026, UX_12 §8a, render screen 5) add the update written from the plan
// with Copy and Text it, everything that went out, the day's details in the
// kit, and photos from guests with how many wait. The feature map's updates page, on the
// steps hostv2 uses (lib/guestUpdatesKit):
//   - Post an update: on every guest's invite, emailed once to the guests who
//     asked; 3 a day and 20 per event, shown before she hits them; a second tap
//     before any email; take one off the invite;
//   - Questions: unanswered first; tap one to read and reply in a sheet (a
//     reply shows on that guest's invite, emailed only if they asked); block;
//   - Who opened the invite: named only after a guest replied or asked.
// Each reads its own server route on the account hostv2 signed in, and says
// when it can't (signed out, not allowed, unavailable).
import { useEffect, useRef, useState } from 'react';
import { tripWord } from '@app/lib/tripCopy';
import { isAnnouncementsApiConfigured } from '@app/lib/api/announcements';
import { isGuestMessagesApiConfigured, fetchInviteOpens } from '@app/lib/api/guestMessages';
import { openedLine, openDayLine } from '@app/lib/guestInbox';
import { draftGuestBrief, draftGuestUpdate } from '@app/lib/doItForMe';
import { getLastSyncTime } from '@app/lib/api/syncState';
import { UPDATES_LABEL, UPDATES_DETAILS_SUB, photosRowOn } from './updatesSections.js';
import {
  useGuestUpdates, useGuestQuestions, questionBusyLine, updatesRoom, updatesReachLine, updatesLimitLine, updatesFailedLine,
  postingLine, postAndEmailLabel, firstName, inboxWhy, replyHintLine, UPDATE_PLACEHOLDER, replyPlaceholder,
  updateFromPlan, textItHref, usePhotosWaiting,
} from '@app/lib/guestUpdatesKit';
import { unfilledBlanks } from '@app/lib/guestFacing';
import { LINK_PLACEHOLDER, withLink } from '@app/lib/inviteMessageDraft';
import { listSentMessages } from '@app/lib/commApi';
import { buildMessageTimeline, filterTimeline } from '@app/lib/messageTimeline';
import { readProfile, readAcct, retryPlanSave, useSendReady, NotReady } from './sendKit.jsx';
import { updatesNotReady } from './linkNotReady.js';
import { recordHandoff } from '@app/lib/sendLedger';
import { GUEST_BRIEF } from '@app/lib/planCalendar';

// What the old draft sheet called this draft; a hand-off is recorded under it.
const UPDATE_TITLE = 'Update to everyone';
import { useKitHost } from './kitHost.js';
import TextQueue from './TextQueue.jsx';
import { lateChange, lateChangeRecipients, lateChangeText, changeTextedEdit, isChangeTexted, allToldEdit } from '@app/lib/lateChange';
import Sheet from './Sheet.jsx';

const when = (iso) => { try { return new Date(iso).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }); } catch { return ''; } };
const chev = <svg className="gk-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>;

// THE NEWS, NOT THE TEMPLATE (owner 12/11, markup "redesign" on the compose box): the plan writes the
// greeting and sign-off; the one thing it can't know is the news. So the page asks for the news in one field,
// shows the plan's words around it, quietly, and puts the whole message together. "Edit all the words" opens
// the full text. Post is the one lit key; Copy and Text it wait until there is something to send.
const splitAtBlank = (text, blank) => {
  const i = blank ? text.indexOf(blank) : -1;
  if (i < 0) return null;
  const tidy = (t) => t.replace(/^\s+|\s+$/g, '');
  return { lead: tidy(text.slice(0, i)), tail: tidy(text.slice(i + blank.length)), blank };
};
const joinNews = (parts, news) => [parts.lead, news.trim(), parts.tail].filter(Boolean).join('\n\n');

function Updates({ ev, save }) {
  const u = useGuestUpdates(ev.id);
  const kitHost = useKitHost();
  const Hold = kitHost && kitHost.neuHold;
  // WRITTEN FROM THE PLAN (render screen 5): the plan's own update (the old sheet's "Update everyone" draft).
  const [fromPlan] = useState(() => updateFromPlan(ev, readProfile()));
  const [parts] = useState(() => splitAtBlank(fromPlan, unfilledBlanks(fromPlan)[0]));
  const [whole, setWhole] = useState(!parts);
  const [news, setNews] = useState('');
  const [draft, setDraft] = useState(fromPlan);
  const [copied, setCopied] = useState('');
  // THE COMPOSER IS CLOSED UNTIL SHE TAPS (owner ruling 12/17/2026, "go with your recommendations", Calls/Checklist/Guests audit G3): it was a
  // raised card of kinds, a field, Post, Copy and Text it on every visit, so the page never read as "what went out". One key opens it. Words she
  // has already typed keep it open (a draft is never hidden), and a posted update closes it again. Nothing about posting changes.
  const [open, setOpen] = useState(false);
  const composeRef = useRef(null);
  useEffect(() => { if (open && composeRef.current) { const f = composeRef.current.querySelector('textarea'); if (f) f.focus(); } }, [open]);
  const text = whole ? draft : (news.trim() ? joinNews(parts, news) : '');
  const blanks = whole ? unfilledBlanks(draft) : [];
  const ready = !!text.trim() && !blanks.length;
  const shown = open || !!news.trim() || (!!draft.trim() && draft !== fromPlan);
  // A hand-off she makes herself is recorded on the plan, as the old draft sheet
  // did (lib/sendLedger), so "Everything that went out" lists it: "copied to
  // send" or "by text", never "sent". For guests, so it files under them.
  const handedOff = (channel) => { if (save) save({ patch: { sendLedger: recordHandoff(ev.sendLedger, UPDATE_TITLE, channel, new Date().toISOString(), { kind: 'guests' }) }, msg: null }); };
  const copy = () => {
    const ok = () => { setCopied('Copied. Nothing was sent.'); handedOff('copy'); };
    const no = () => setCopied('Couldn’t copy here. Select the words and copy them.');
    try { navigator.clipboard.writeText(text).then(ok, no); } catch { no(); }
  };
  // THE DEPTH LOOK (canvas SD8): what kind of news it is. Each key writes that kind's note from the plan; General is the plan's own.
  const [kind, setKind] = useState('general');
  const pickKind = (k, type) => {
    let body = '';
    try { body = draftGuestUpdate(ev, { type }, readProfile()).body || ''; } catch { body = ''; }
    setKind(k); setDraft(body); setWhole(true); setNews(''); setCopied(''); u.setConfirm(false);
  };
  const openWhole = () => { setDraft(news.trim() ? joinNews(parts, news) : fromPlan); setWhole(true); u.setConfirm(false); };
  if (!isAnnouncementsApiConfigured()) return <p className="fine">Updates to everyone aren’t switched on yet.</p>;
  if (u.st === undefined) return <p className="fine" role="status">Loading updates…</p>;
  if (u.st.failed) return <p className="fine" data-updates-failed>{updatesFailedLine(u.st)}</p>;
  const { limits, announcements } = u.st;
  const { dayLeft, eventLeft, canPost } = updatesRoom(limits);
  const live = announcements.filter((a) => !a.removed);
  const post = async (held) => { if (await u.post(text, { held: held === true })) { setNews(''); setDraft(parts ? fromPlan : ''); setWhole(!parts); setCopied(''); setOpen(false); } };
  return (<>
    <div className="gk-upd" ref={composeRef} data-update-compose data-open={canPost ? (shown ? 'true' : 'false') : undefined} data-ready={ready ? 'true' : 'false'}>
      <p className="gk-upd-to" data-updates-reach>{updatesReachLine(u.emailN)}</p>
      {canPost && !shown ? (
        <button type="button" className="primary gk-upd-post gk-upd-open" data-update-open aria-expanded="false" onClick={() => setOpen(true)}>Write an update</button>
      ) : canPost ? (<>
        {Hold && (
          <div className="gk-upd-kinds" role="group" aria-label="What kind of update" data-update-kinds>
            {[['general', 'General', 'general'], ['time', 'Time', 'time'], ['place', 'Place', 'location'], ['parking', 'Parking', 'parking'], ['rain', 'Rain', 'rain']].map(([k, label, type]) => (
              <button key={k} type="button" className="gk-upd-kind" aria-pressed={kind === k} data-update-kind={k} onClick={() => pickKind(k, type)}>{label}</button>
            ))}
          </div>
        )}
        {!whole ? (<>
          {parts.lead && <p className="gk-upd-plan" data-update-lead>{parts.lead}</p>}
          <textarea className="gk-field gk-upd-news" rows={3} maxLength={1000} value={news}
            onChange={(e) => { setNews(e.target.value); u.setConfirm(false); setCopied(''); }}
            aria-label="The news for every guest" placeholder={UPDATE_PLACEHOLDER} data-update-news />
          {parts.tail && <p className="gk-upd-plan" data-update-tail>{parts.tail}</p>}
          <p className="gk-upd-meta"><span data-update-from-plan>The rest is written from your plan.</span>{' '}
            <button className="link" data-update-edit-all onClick={openWhole}>Edit all the words</button></p>
        </>) : (<>
          <textarea className="gk-field" rows={6} maxLength={1000} value={draft} onChange={(e) => { setDraft(e.target.value); u.setConfirm(false); setCopied(''); }}
            aria-label="Your update to every guest" placeholder={UPDATE_PLACEHOLDER} />
          {blanks.length > 0 && <p className="fine warn" data-update-blank>Replace {blanks[0]} with your news, or take it out.</p>}
        </>)}
        {Hold && u.emailN > 0 ? (<>
          {/* THE DEPTH LOOK (canvas GA10): an email can't be taken back, so the confirm is a hold, not a second tap. */}
          {ready && <p className="fine warn" data-update-email-warn>Written from your plan. Edit it before it goes. An email can’t be taken back once it’s sent.</p>}
          <Hold className="primary gk-upd-post" disabled={!ready || u.busy === 'post'} onSend={() => post(true)}>{u.busy === 'post' ? 'Posting…' : 'Hold to email ' + u.emailN + (u.emailN === 1 ? ' guest' : ' guests')}</Hold>
        </>) : null}
        <button className="primary gk-upd-post" data-update-post hidden={!!(Hold && u.emailN > 0)} disabled={!ready || u.busy === 'post'} onClick={post}>
          {u.busy === 'post' ? 'Posting…' : u.confirm ? postAndEmailLabel(u.emailN) : ready ? 'Post to every invite' : (whole ? 'Post to every invite' : 'Write the news to post it')}
        </button>
        {u.confirm && <p className="fine warn">An email can’t be taken back once it’s sent. <button className="link" onClick={() => u.setConfirm(false)}>Not yet</button></p>}
        {ready && !u.confirm && (
          <div className="gk-upd-also" data-update-also>
            <span className="gk-upd-or">Or send it yourself</span>
            <button className="gk-upd-key" data-update-copy onClick={copy}>Copy</button>
            <a className="gk-upd-key" data-update-text href={textItHref(text)} onClick={() => handedOff('sms')}>Text it</a>
          </div>
        )}
        {copied && <p className="done" role="status" data-update-copied>{copied}</p>}
        {u.busy === 'post' && <p className="fine" role="status">{postingLine(u.emailN)}</p>}
      </>) : <p className="fine" data-updates-limit>{updatesLimitLine(limits, eventLeft)}</p>}
      <p className="gk-upd-left" data-updates-left>{dayLeft} of {limits.per_day} left today · {eventLeft} of {limits.per_event} left for this event</p>
    </div>
    {u.err && <p className="fine warn" role="alert">{u.err}</p>}
    {u.line && <p className="done" role="status" data-update-status>{u.line}</p>}
    {live.length > 0 && (
      <div className="grp" data-update-list>
        {live.map((a) => (
          <div className="row update" key={a.id}>
            <span className="nm"><small>{when(a.created_at)}</small>{a.body}</span>
            <button className="link" disabled={u.busy === a.id} onClick={() => u.remove(a)}>Take it off</button>
          </div>
        ))}
      </div>
    )}
  </>);
}

function ThreadSheet({ q, onDone }) {
  const { open } = q;
  const t = open.thread; const f = firstName(t.guest_name);
  return (
    <Sheet label={'Conversation with ' + t.guest_name} onDone={onDone}>
      <div className="grabber" aria-hidden="true" />
      <div className="sheethead"><h2>{t.guest_name}</h2><button className="link" onClick={onDone}>Done</button></div>
      <ol className="thread" data-thread-open>
        {open.messages.map((m, i) => <li key={i} className={m.author === 'host' ? 'me' : 'them'}><b>{m.author === 'host' ? 'You' : f}</b>{m.body}</li>)}
      </ol>
      {!t.blocked && (<>
        <textarea className="gk-field" rows={3} maxLength={1000} value={q.draft} onChange={(e) => q.setDraft(e.target.value)}
          aria-label={'Your reply to ' + t.guest_name} placeholder={replyPlaceholder(t.guest_name)} />
        <p className="fine" data-reply-email>{replyHintLine(t)}</p>
        <button className="primary" data-reply-send disabled={!!q.busy || !q.draft.trim()} onClick={q.reply}>{q.busy === 'reply' ? 'Sending…' : 'Send your reply'}</button>
      </>)}
      {/* The wait is said in the thread, by what it is doing (G68, 11/19/2026),
          as on the old Guest list: theHostAnswersGuestQuestions' default path. */}
      {q.busy && <p className="fine" role="status" data-busy-line>{questionBusyLine(q.busy, t.guest_name)}</p>}
      {q.err && <p className="fine warn" role="alert">{q.err}</p>}
      {q.line && <p className="done" role="status" data-reply-status>{q.line}</p>}
      <button className="link" data-block disabled={!!q.busy} onClick={() => q.block(!t.blocked)}>{t.blocked ? 'Unblock ' + f : 'Block ' + f + '’s questions'}</button>
    </Sheet>
  );
}

function Questions({ eventId }) {
  const q = useGuestQuestions(eventId);
  const kh = useKitHost();
  if (!isGuestMessagesApiConfigured()) return <p className="fine">Guest questions aren’t switched on yet.</p>;
  if (q.rows === undefined) return <p className="fine" role="status">Loading guests’ questions…</p>;
  if (q.rows.failed) return <p className="fine" data-questions-failed>{inboxWhy(q.rows.failed, 'guests’ questions')}</p>;
  return (<>
    {kh && kh.neuHold && (() => {
      // THE DEPTH LOOK (canvas GA10): the question waiting longest is quoted, with a field to answer it; the field opens the conversation.
      const t = q.rows.find((r) => r.unanswered && !r.blocked);
      return t ? (
        <div className="gk-ans" data-answer-first>
          <p className="gk-ans-q"><span>“{t.last_body}”</span> — {firstName(t.guest_name)}</p>
          <button type="button" className="gk-ans-field" data-answer-open onClick={() => q.openThread(t.id)}>Answer {firstName(t.guest_name)}</button>
        </div>
      ) : null;
    })()}
    {!q.rows.length ? <p className="fine">No questions yet. Guests can ask you one from their invite link; it lands here.</p> : (
      <div className="grp" data-questions>
        {q.rows.map((t) => (
          <button className="row gk-go" key={t.id} data-thread={t.id} data-unanswered={t.unanswered && !t.blocked ? 'true' : 'false'} onClick={() => q.openThread(t.id)}>
            <span className="nm">{t.guest_name}<small>{t.last_body ? (t.last_author === 'host' ? 'You: ' : '') + t.last_body : ''}</small></span>
            <span className={'val' + (t.unanswered && !t.blocked ? ' next' : '')}>{t.blocked ? 'Blocked' : t.unanswered ? 'Waiting' : 'Answered'}</span>{chev}
          </button>
        ))}
      </div>
    )}
    {!q.open && q.err && <p className="fine warn" role="alert">{q.err}</p>}
    {q.open && <ThreadSheet q={q} onDone={q.close} />}
  </>);
}

const initialsOf = (n) => String(n || '').trim().split(/\s+/).map((w) => w[0] || '').join('').slice(0, 2).toUpperCase() || '?';

function Opens({ eventId }) {
  const kh = useKitHost();
  const neu = !!(kh && kh.neuHold);
  const [data, setData] = useState(undefined);
  useEffect(() => {
    if (!isGuestMessagesApiConfigured() || !eventId) return undefined;
    let live = true;
    fetchInviteOpens(eventId).then((r) => { if (live) setData(r); });
    return () => { live = false; };
  }, [eventId]);
  if (!isGuestMessagesApiConfigured() || data === undefined) return null;
  if (!data.ok) return <p className="fine" data-invite-opens>{inboxWhy(data.reason, 'when guests opened the invite')}</p>;
  const named = data.guests.map((g) => openedLine(g)).filter(Boolean);
  const days = data.days.slice(0, 7).map(openDayLine).filter(Boolean);
  return (
    <section data-invite-opens>
      <h3 className="sh">{UPDATES_LABEL.opens}</h3>
      {!named.length && !days.length ? <p className="fine">No one has opened the invite link yet.</p> : (<>
        {neu && data.guests.some((g) => openedLine(g)) && (
          <div className="gk-opens" data-opened-tokens>
            {data.guests.filter((g) => openedLine(g)).map((g, i) => <span key={i} className="gk-opentok" data-opened-token title={openedLine(g)} role="img" aria-label={openedLine(g)}>{initialsOf(g.guest_name)}</span>)}
          </div>
        )}
        {named.length > 0 && <div className="grp">{named.map((l, i) => <div className="row" key={i} data-opened-guest>{l}</div>)}</div>}
        {days.length > 0 && <><p className="fine">Everyone, by day (not named):</p><div className="grp">{days.map((l, i) => <div className="row" key={i} data-opened-day>{l}</div>)}</div></>}
        <p className="fine">A name shows only after that guest replied or asked a question. Opening isn’t reading.</p>
      </>)}
    </section>
  );
}

// EVERYTHING THAT WENT OUT (render screen 5): the old Messages view's guest
// rows, read from the same timeline (lib/messageTimeline): the invite, the
// nudges and the updates, to whom, how, when and the true status. Read only.
// Signed out, only what this device sent shows, and it says so.
// EVERYONE, TOO (Guests path audit F-06; owner 12/3/2026, option a): the same
// timeline the Messages sheet reads, for guests by default and, one tap over,
// for everyone the plan wrote to (vendors, co-hosts, helpers). hostv2 hands in
// its helpers and their answers (host.messageExtras); without it, Everyone
// shows what the server and this device sent.
function WentOut({ ev, startOn = 'guests' }) {
  const host = useKitHost();
  const [group, setGroup] = useState(startOn === 'all' ? 'all' : 'guests');
  const ref = useRef(null);
  useEffect(() => { if (startOn === 'all' && ref.current) { try { ref.current.scrollIntoView({ block: 'start' }); } catch { /* the page is still right */ } } }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const [server, setServer] = useState({ status: 'loading' });
  useEffect(() => {
    let live = true;
    listSentMessages(ev.id).then((r) => { if (live) setServer(r); });
    return () => { live = false; };
  }, [ev.id]);
  const extras = (host && host.messageExtras && host.messageExtras()) || {};
  const { entries, note, empty } = buildMessageTimeline({ event: ev, server, helpers: extras.helpers, helperAnswers: extras.helperAnswers });
  const rows = filterTimeline(entries, group);
  // NEVER COUNT WHAT IT COULDN'T READ (the Messages sheet's rule, Wave 2 group D):
  // "nothing has gone" only when the history answered; an unreachable one is the
  // note alone.
  const knownEmpty = empty || entries.length > 0;
  // messages_view_opened, once per opening, after the history answers, so the
  // counts are what was shown (the Messages sheet's rule). The host hands in
  // the counter only when Messages was the door.
  const counted = useRef(false);
  useEffect(() => {
    if (counted.current || server.status === 'loading' || !host || typeof host.messagesViewed !== 'function') return;
    counted.current = true;
    host.messagesViewed(entries);
  }, [server.status]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <section data-went-out ref={ref}>
      <h3 className="sh">{UPDATES_LABEL.wentOut}</h3>
      <div className="seg" role="group" aria-label="Who it went to" data-went-group>
        <button aria-pressed={group === 'guests'} onClick={() => setGroup('guests')}>{tripWord(ev, 'wentGuests', 'Guests')}</button>
        <button aria-pressed={group === 'all'} onClick={() => setGroup('all')}>Everyone</button>
      </div>
      {server.status === 'loading' ? <p className="fine" role="status">Loading what the app sent…</p>
        : !rows.length ? (knownEmpty && <p className="fine" data-went-empty>{group === 'all'
          ? tripWord(ev, 'wentEmpty', 'Nothing has gone out yet. The invite, nudges, updates and what you send the people you’re hiring, co-hosts and helpers show here.')
          : tripWord(ev, 'wentEmptyTo', 'Nothing has gone to guests yet. The invite, nudges and updates show here: to whom, how and when.')}</p>) : (
          <div className="grp">
            {rows.map((e) => (
              <div className="row" key={e.key} data-went={e.key}>
                {/* Each entry's detail too (the helper's answer, a co-host's
                    "Joined …" and "Invite email: …"), as the Messages sheet drew
                    it: Messages opens this list on the default path (flip
                    triage, 12/4/2026; theMessagesViewTellsTheTruth). */}
                <span className="nm">{e.who || e.what}
                  {/* Line 2 what it was (one line, the full text in the title), line 3 how and when
                      (kit.css, [data-went-out] .row; owner 12/18/2026: it was one cramped line). */}
                  {e.who && e.what && <small data-went-line="what" title={e.what}>{e.what}</small>}
                  {(e.how || e.when) && <small data-went-line="how">{e.how && <span>{e.how}</span>}{e.how && e.when ? ' · ' : null}{e.when && <span>{e.when}</span>}</small>}
                  {(e.detail || []).map((d) => (
                    <small key={d} data-went-detail>{e.detailTone ? <b className={e.detailTone === 'ok' ? 'ok' : 'warn'}>{d}</b> : d}</small>
                  ))}</span>
                <span className={'val' + (e.tone === 'ok' ? ' ok' : '')} data-went-long={String(e.status || '').length > 18 ? '' : undefined}>{e.status}</span>
              </div>
            ))}
          </div>
        )}
      {note && server.status !== 'loading' && <p className="fine" data-went-note>{note}</p>}
    </section>
  );
}

// SEND THE DAY'S DETAILS (render screen 5), in the kit, not the old sheet: the
// guest brief written from the plan (doItForMe draftGuestBrief, the old sheet's
// "Send the details") with the checked reply link. Same rules as the update: a
// blank keeps Copy and Text it off; each hand-off is recorded for her guests.
function DetailsSheet({ ev, save, onDone }) {
  const { acct, link, ready, check, recheck } = useSendReady(ev);
  // Until the reply link is checked the draft holds its place (as the old sheet
  // did) and every hand-off waits; the words can still be read and edited.
  const written = (() => { try { return draftGuestBrief(ev, readProfile(), { rsvpUrl: link.url || LINK_PLACEHOLDER }).body || ''; } catch { return ''; } })();
  const [text, setText] = useState(null);
  const [done, setDone] = useState('');
  const body = text == null ? written : text;
  const blanks = unfilledBlanks(body);
  const others = blanks.filter((b) => b !== LINK_PLACEHOLDER);
  // What leaves: her words with the checked link where its place is held.
  const out = withLink(body, link.url);
  const ok = ready && !!out.trim() && !others.length && !out.includes(LINK_PLACEHOLDER);
  const handedOff = (channel) => { if (save) save({ patch: { sendLedger: recordHandoff(ev.sendLedger, GUEST_BRIEF, channel, new Date().toISOString(), { kind: 'guests' }) }, msg: null }); };
  const copy = () => {
    const yes = () => { setDone('Copied. Nothing was sent.'); handedOff('copy'); };
    const no = () => setDone('Couldn’t copy here. Select the words and copy them.');
    try { navigator.clipboard.writeText(out).then(yes, no); } catch { no(); }
  };
  return (
    <Sheet label="Send the day’s details" onDone={onDone}>
      <div className="grabber" aria-hidden="true" />
      <div className="sheethead"><h2>Send the day’s details</h2><button className="link" onClick={onDone}>Done</button></div>
      <div className="sendbody">
        {!ready && <NotReady acct={acct} link={link} check={check} recheck={recheck} />}
        <>
          <textarea className="gk-field" data-details rows={10} aria-label="The day’s details" value={body} onChange={(e) => { setText(e.target.value); setDone(''); }} />
          <p className="fine">Written from your plan. Edit it before it goes.</p>
          {others.length > 0 && <p className="fine warn" data-details-blank>Fill in {others[0]} first, or take it out.</p>}
          {done && <p className="done" role="status" data-details-copied>{done}</p>}
          <div className="addrow">
            <button className="link" data-details-copy disabled={!ok} onClick={copy}>Copy</button>
            {ok ? <a className="link" data-details-text href={textItHref(out)} onClick={() => handedOff('sms')}>Text it</a>
              : <button className="link" data-details-text disabled>Text it</button>}
          </div>
        </>
      </div>
    </Sheet>
  );
}

// PHOTOS FROM GUESTS (render screen 5): the row and how many wait for her
// approval (lib/guestUpdatesKit usePhotosWaiting), from the event day on (the
// old sheet's rule); it opens hostv2's photos, where she approves them.

// THE DAY, TIME OR PLACE MOVED (owner, 12/28/2026): the guests hold the old one. The one place it is said and done: who to text,
// with the new details written, one at a time (TextQueue), and "Mark everyone told". The post below reaches those who asked for email.
function LateChange({ ev, save, canPost }) {
  const late = lateChange(ev);
  const [texting, setTexting] = useState(false);
  const [marked, setMarked] = useState(null);
  if (!late) return null;
  const r = lateChangeRecipients(ev);
  const markSent = (g) => { const ed = changeTextedEdit(ev, g); save(ed); setMarked({ name: g.name || 'This guest', undo: ed.undo }); };
  return (
    <section className="gk-upd" data-late-change>
      <p className="fine warn" data-late-line>{late.line}</p>
      {canPost && late.what && <p className="fine">Your invite page already shows the new {late.what}. Post an update below to point it out; guests who asked for email get it by email.</p>}
      {r.text.length > 0 && !texting && <button type="button" className="primary" data-late-texts onClick={() => setTexting(true)}>Text {r.text.length === 1 ? '1 guest' : r.text.length + ' guests'}, one at a time</button>}
      {texting && <TextQueue list={r.text} body={lateChangeText(ev, readProfile())} isSent={(g) => isChangeTexted(ev, g)} onSent={markSent} what="change" pending="Not told yet" doneLine="That’s everyone with a phone number." />}
      {marked && <p className="done" role="status">{marked.name} marked sent by you. <button className="link" data-undo-sent onClick={() => { save({ patch: marked.undo(ev), msg: null }); setMarked(null); }}>Undo</button></p>}
      {r.noPhone.length > 0 && <p className="fine" data-late-no-phone>No phone number, so tell them another way: {r.noPhone.map((g) => g.name || 'A guest').join(', ')}.</p>}
      <button type="button" className="link" data-late-all-told onClick={() => save(allToldEdit())}>Mark everyone told</button>
    </section>
  );
}

export default function UpdatesPage({ ev, save, nav, status, openSheet = null }) {
  const [details, setDetails] = useState(false);
  // PHOTOS FROM GUESTS, HERE (Guests path audit F-05, 12/3/2026; UX_12 §8a
  // line 209): when hostv2 hands the kit its photo panel (?parts=new), the
  // photos open as a sheet over this page, not the old Guest list.
  const [photosUp, setPhotosUp] = useState(() => openSheet === 'photos');
  const host = useKitHost();
  const photosOn = photosRowOn(ev, !!(host && host.photos));
  const waiting = usePhotosWaiting(ev.id, photosOn);
  // A plan never saved to an account has no updates, questions or opens to read:
  // say so once and ask the server for nothing (no signed-out 401s).
  const [acctNow, setAcctNow] = useState({ state: 'checking' });
  const [, again] = useState(0);
  useEffect(() => { let live = true; readAcct().then((a) => { if (live) setAcctNow(a); }); return () => { live = false; }; }, []);
  if (!getLastSyncTime(ev.id)) {
    // The words and the action are linkNotReady's (sample, signed in, signed out): a signed-in
    // host is never asked to sign in, and a sample says it is one (owner, 12/8/2026).
    const n = updatesNotReady({ signedIn: acctNow.state === 'in', host, ev });
    return (
      <main className="view" data-view="updates">
        {nav}
        {status}
        <LateChange ev={ev} save={save} />
        {acctNow.state === 'checking' && !(host && host.sample)
          ? <p className="fine" role="status">Checking your account…</p>
          : <p className="fine" data-updates-signed-out>{n.why}
          {n.action === 'sign-in' && <> <button className="link" onClick={host.openSignIn}>{n.label}</button></>}
          {n.action === 'open-app' && <> <a className="link" href="../hostv2/">{n.label}</a></>}
          {n.action === 'try-again' && <> <button className="link" data-updates-try-again onClick={() => { retryPlanSave(ev).then(() => again((x) => x + 1)); }}>{n.label}</button></>}
          </p>}
        <WentOut ev={ev} startOn={openSheet === 'everyone' ? 'all' : 'guests'} />
      </main>
    );
  }
  return (
    <main className="view" data-view="updates">
      {nav}
      {status}
      <LateChange ev={ev} save={save} canPost />
      <h3 className="sh">{UPDATES_LABEL.post}</h3>
      <Updates ev={ev} save={save} />
      <h3 className="sh">{UPDATES_LABEL.questions}</h3>
      <Questions eventId={ev.id} />
      <Opens eventId={ev.id} />
      <WentOut ev={ev} startOn={openSheet === 'everyone' ? 'all' : 'guests'} />
      <div className="grp" data-day-rows>
        <button className="row gk-go" data-send-details onClick={() => setDetails(true)}><span className="nm">{UPDATES_LABEL.details}<small>{UPDATES_DETAILS_SUB}</small></span>{chev}</button>
        {photosOn && (
          <button className="row gk-go" data-photos-waiting onClick={host.photosPanel ? () => setPhotosUp(true) : host.photos}>
            <span className="nm">{UPDATES_LABEL.photos}</span>
            {waiting > 0 && <span className="val warn">{waiting} waiting</span>}{chev}
          </button>
        )}
      </div>
      {details && <DetailsSheet ev={ev} save={save} onDone={() => setDetails(false)} />}
      {photosUp && host && host.photosPanel && (
        <Sheet label="Photos from guests" onDone={() => setPhotosUp(false)} data-photos-sheet>
          <div className="grabber" aria-hidden="true" />
          <div className="sheethead"><h2>Photos from guests</h2><button className="link" onClick={() => setPhotosUp(false)}>Done</button></div>
          {host.photosPanel()}
        </Sheet>
      )}
    </main>
  );
}
