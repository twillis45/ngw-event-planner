// YOUR INVITE: THE WORDS (G2c-2b step 4; owner, 11/28/2026, UX_12 §8a, render
// screen 4). What the old Guests sheet's invite card did, in the kit:
//   - Edit the words, not only pick a voice; the edit is saved and is what goes
//     out (lib/inviteMessageDraft saveDraftEdit, the record both shells save);
//   - Copy the invite, with the checked reply link in it (lib/inviteSend, the
//     same check the send sheet runs); copying sends nothing;
//   - What went out: the words sent and who got them, read only
//     (invitesSentMessage and sentRecipients, the old sheet's "What went out").
// COPY WAITS LIKE SEND (invite audit bug 2, owner-approved 12/4/2026): with a
// gap (lib/inviteGaps, the list that holds Send), Copy and Edit the words show
// "Before it can go out" instead of the invite or its words. Copy had handed
// over a pasteable invite with a live reply link and no place in it.
import { useState } from 'react';
import { LINK_PLACEHOLDER, saveDraftEdit, withLink, sentRecipients } from '@app/lib/inviteMessageDraft';
import { useSendReady, NotReady } from './sendKit.jsx';
import Sheet from './Sheet.jsx';
import { inviteSentLine } from '@app/lib/guestPath';

const VOICE = { 'as-written': 'As written', tighter: 'Tighter', warmer: 'Warmer', playful: 'Playful', formal: 'Formal' };
const when = (iso) => {
  const t = Date.parse(String(iso || ''));
  if (!Number.isFinite(t)) return '';
  const d = new Date(t);
  return d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' }) + ' · '
    + d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
};

export const GAP = { date: 'The day', time: 'The time guests arrive', place: 'Where it is', name: 'The event’s name', address: 'The street address', stays: 'A name for each rental' };

/** The rows of "Before it can go out" (inside its .grp data-invite-check): the day, time and place always; the rest when missing. */
// fix (Your invite, renders frame 2, 12/4/2026): (key) => the row's own fix, drawn
// under its answer, so a missing fact is set where it is named.
export function GapRows({ ev, gaps, unnamed = [], fix = null }) {
  return (<>
      {['date', 'time', 'place', 'name', 'address', 'stays'].filter((k) => gaps.includes(k) || ['date', 'time', 'place'].includes(k)).map((k) => {
        const own = fix && gaps.includes(k) ? fix(k) : null;
        return (
          <div className={'row' + (own ? ' gk-gaprow' : '')} key={k} data-gap={k} data-ok={gaps.includes(k) ? '0' : '1'}>
            <span>{GAP[k]}</span>
            <span className={'val' + (gaps.includes(k) ? ' warnv' : ' ok')}>{gaps.includes(k) ? (k === 'time' && String(ev.startTime || '').trim() ? 'Not confirmed' : k === 'stays' ? (unnamed.length === 1 ? '1 to name' : unnamed.length + ' to name') : 'Missing') : 'Set'}</span>
            {own && <div className="gk-fix">{own}</div>}
          </div>
        );
      })}
  </>);
}

/** In a sheet: what holds the invite, and where to set it. With `back` (a sheet
 *  opened from Your invite, owner-approved render f3, 12/4/2026), the sheet's one
 *  lit button closes it onto Your invite, where each missing fact is fixed in its row. */
function NotYet({ ev, gaps, unnamed, what, back }) {
  return (<>
    <h3 className="sh">Before it can go out</h3>
    <div className="grp" data-invite-check><GapRows ev={ev} gaps={gaps} unnamed={unnamed} /></div>
    <p className="fine" data-not-yet>{what} {back ? 'Each one is fixed in its row on Your invite.' : 'Close this and set them on Your invite.'}</p>
    {back && <button className="primary" data-fix-on-invite onClick={back}>Fix them on Your invite</button>}
  </>);
}

function InviteSheet({ label, onDone, children }) {
  return (
    <Sheet label={label} onDone={onDone}>
      <div className="grabber" aria-hidden="true" />
      <div className="sheethead"><h2>{label}</h2><button className="link" onClick={onDone}>Done</button></div>
      <div className="sendbody">{children}</div>
    </Sheet>
  );
}

/** Her words, edited in place. The reply link's marker must stay, or guests can't reply. */
export function WordsSheet({ ev, body, voice, save, onDone, gaps = [], unnamed = [] }) {
  const [text, setText] = useState(body);
  const noLink = !text.includes(LINK_PLACEHOLDER);
  const keep = () => {
    save(saveDraftEdit({ body: text, voice, edited: true, line: String(ev.deckLine || '').trim(), now: new Date().toISOString() }));
    onDone();
  };
  return (
    <InviteSheet label="Edit the words" onDone={onDone}>
      {gaps.length ? <NotYet ev={ev} gaps={gaps} unnamed={unnamed} what="The words are written from these." /> : (<>
      <textarea className="gk-field" data-words rows={10} aria-label="The message they get" value={text} onChange={(e) => setText(e.target.value)} />
      {noLink
        ? <p className="fine warn" role="alert" data-link-gone>Put back {LINK_PLACEHOLDER} where the reply link should go. Without it, guests can’t reply.</p>
        : <p className="fine">{LINK_PLACEHOLDER} becomes your reply link when it’s sent.</p>}
      <button className="primary" data-save-words disabled={noLink || text === body} onClick={keep}>Save these words</button>
      </>)}
    </InviteSheet>
  );
}

/** The invite with the checked reply link in it, to paste anywhere. Nothing is sent. */
export function CopySheet({ ev, body, onDone, gaps = [], unnamed = [] }) {
  const { link, ready, acct, check, recheck } = useSendReady(ev);
  const [done, setDone] = useState('');
  const full = withLink(body, link.url);
  const copy = () => {
    const ok = () => setDone('Copied, with your reply link.');
    const no = () => setDone('Couldn’t copy here. Select the words above and copy them.');
    try { navigator.clipboard.writeText(full).then(ok, no); } catch { no(); }
  };
  return (
    <InviteSheet label="Copy the invite" onDone={onDone}>
      {gaps.length ? <NotYet ev={ev} gaps={gaps} unnamed={unnamed} what="An invite without these can’t be copied." back={onDone} />
        : !ready ? <NotReady acct={acct} link={link} check={check} recheck={recheck} /> : (<>
        <div className="msg" data-copy-text>{full}</div>
        <p className="fine">Copying sends nothing. Paste it into a message or a post.</p>
        {done ? <p className="done" role="status" data-copied>{done}</p> : null}
        <button className="primary" data-copy onClick={copy}>Copy</button>
      </>)}
    </InviteSheet>
  );
}

/** What went out: when, the words, and who got them, read only. */
export function SentSheet({ ev, onDone }) {
  const sent = ev.invitesSentMessage || {};
  const rows = sentRecipients(ev);
  return (
    <InviteSheet label="What went out" onDone={onDone}>
      <p className="fine">Read only. This is what your guests have.</p>
      <p className="fine" data-sent-at>{inviteSentLine(ev, when(sent.at))} · {VOICE[sent.voice] || 'Your own words'}</p>
      <div className="msg" data-sent-words>{sent.subject ? sent.subject + '\n\n' : ''}{sent.body}</div>
      <h3 className="sh">Who got it</h3>
      {rows.length ? (
        <div className="grp" data-sent-to>
          {rows.map((g) => (
            <div className="row" key={g.id} data-sent-guest={g.id}>
              <span className="nm">{g.name}<small>{g.channel}</small></span>
              <span className={'val' + (g.tone === 'ok' ? ' ok' : '')}>{g.status}</span>
            </div>
          ))}
        </div>
      ) : <p className="fine">Nobody on your list is marked invited yet.</p>}
      <p className="fine">“Email” means the email service took it. “By you” is your word that you sent it yourself. To change something guests already have, post an update in Updates and questions.</p>
    </InviteSheet>
  );
}
