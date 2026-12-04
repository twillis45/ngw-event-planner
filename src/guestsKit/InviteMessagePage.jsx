// MESSAGE (owner-approved invite renders, frames 4a and r2-5, 12/4/2026).
// Pushed from Your invite's Message row: the words guests get, in each voice
// (lib/doItForMe draftInvite), and "Edit the words", the one lit button.
// A voice picked is kept (lib/inviteMessageDraft saveDraftEdit, unedited), so
// Your invite's row, Copy and the send all use it; "Save this version" is gone:
// her pick is saved when she makes it.
// HER WORDS STAY HERS (invite audit bug 1, owner-approved 12/4/2026, #461):
// once she has saved her own edit, the message reads "Your own words" and no
// voice is lit. A voice tap asks "Replace your edits?": "Keep my words" (lit,
// the default) or "Replace".
import { useMemo, useState } from 'react';
import { draftInvite, inviteVoicesFor } from '@app/lib/doItForMe';
import { LINK_PLACEHOLDER, saveDraftEdit } from '@app/lib/inviteMessageDraft';
import { inviteGaps } from '@app/lib/inviteGaps';
import { unnamedStays } from '@app/lib/stayNames';
import { WordsSheet } from './InviteSheets.jsx';
import Sheet from './Sheet.jsx';
import { readProfile } from './sendKit.jsx';
import { inviteWords, VOICE } from './InvitePage.jsx';

export default function InviteMessagePage({ ev, save, nav, status }) {
  const profile = useMemo(readProfile, []);
  const voices = useMemo(() => { try { return inviteVoicesFor(ev); } catch { return ['as-written']; } }, [ev]);
  const words = inviteWords(ev, profile);
  const unnamed = unnamedStays(ev);
  const gaps = [...inviteGaps(ev), ...(unnamed.length ? ['stays'] : [])];
  const [editing, setEditing] = useState(false);
  // A voice tapped over her own words waits on "Replace your edits?"; null: not asking.
  const [asking, setAsking] = useState(null);
  const written = (v) => { try { return draftInvite(ev, profile, { rsvpUrl: LINK_PLACEHOLDER, voice: v }).body || ''; } catch { return ''; } };
  const keep = (v, msg) => {
    const ed = saveDraftEdit({ body: written(v), voice: v, edited: false, line: String(ev.deckLine || '').trim(), now: new Date().toISOString() });
    save(msg ? { ...ed, msg } : ed);
  };
  const pick = (v) => {
    if (words.own) { setAsking(v); return; }
    if (v !== words.voice) keep(v, (VOICE[v] || v) + ' it is. Nothing was sent.');
  };
  const replaceWith = (v) => { setAsking(null); keep(v, 'Your edits were replaced with the ' + (VOICE[v] || v) + ' version. Nothing was sent.'); };

  return (<>
    <main className="view" data-view="invite-message">
      {nav}
      {status}
      <div className="seg voices" role="group" aria-label="How it sounds">
        {voices.map((v) => <button key={v} aria-pressed={!words.own && words.voice === v} onClick={() => pick(v)}>{VOICE[v] || v}</button>)}
      </div>
      {words.own && <p className="fine" data-own-words>Your own words</p>}
      <div className="msg" data-message>{words.body}</div>
      <p className="fine">The reply link goes in when it’s sent.</p>
    </main>
    <div className="action"><button className="primary" data-edit-words onClick={() => setEditing(true)}>Edit the words</button></div>
    {editing && <WordsSheet ev={ev} body={words.body} voice={words.voice} save={save} gaps={gaps} unnamed={unnamed} onDone={() => setEditing(false)} />}
    {asking && (
      <Sheet label="Replace your edits?" onDone={() => setAsking(null)}>
        <div className="grabber" aria-hidden="true" />
        <div className="sheethead"><h2>Replace your edits?</h2></div>
        <div className="sendbody" data-replace-edits>
          <p className="fine">The {VOICE[asking] || asking} version is written from your plan. Your own words would be gone.</p>
          <button className="primary" data-keep-words onClick={() => setAsking(null)}>Keep my words</button>
          <button className="link" data-replace-words onClick={() => replaceWith(asking)}>Replace</button>
        </div>
      </Sheet>
    )}
  </>);
}
