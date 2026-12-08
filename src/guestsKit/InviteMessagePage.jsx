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
// THE STYLES ARE A SWIPE CARD (renders frames r2-5 and r2-6, 12/4/2026): the
// message is a card with its neighbor styles peeking, "Tighter · 2 of 5" and
// the dots under it, ‹ › beside the dots and "Style: Tighter ⌄" below as the
// tap paths (UX_12). A swipe, an arrow and the menu all go through one pick, so
// over her own words each asks "Replace your edits?" and the card springs back
// unless she picks Replace.
import { useMemo, useState } from 'react';
import { draftInvite, inviteVoicesFor } from '@app/lib/doItForMe';
import { LINK_PLACEHOLDER, saveDraftEdit } from '@app/lib/inviteMessageDraft';
import { inviteGaps } from '@app/lib/inviteGaps';
import { unnamedStays } from '@app/lib/stayNames';
import { WordsSheet } from './InviteSheets.jsx';
import Sheet from './Sheet.jsx';
import { readProfile } from './sendKit.jsx';
import Menu from './KitMenu.jsx';
import useSwipeStep from './useSwipeStep.js';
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
  // Her own words sit where the style she edited from sits: a step goes to its neighbor.
  const at = Math.max(0, voices.indexOf(words.voice));
  const step = (d) => { const i = at + d; if (i >= 0 && i < voices.length) pick(voices[i]); };
  const { dx, handlers } = useSwipeStep(step);
  const styles = voices.map((v) => ({ value: v, name: VOICE[v] || v }));
  // The neighbors peek in their own words, so a swipe shows where it goes.
  const peek = (i) => (i < 0 || i >= voices.length
    ? <div className="ms-peek" aria-hidden="true" />
    : <div className="ms-peek msg" aria-hidden="true" data-peek={voices[i]}>{written(voices[i])}</div>);
  const replaceWith = (v) => { setAsking(null); keep(v, 'Your edits were replaced with the ' + (VOICE[v] || v) + ' version. Nothing was sent.'); };

  return (<>
    <main className="view" data-view="invite-message">
      {nav}
      {status}
      <section className="ms" aria-roledescription="carousel" aria-label="Message styles" data-message-styles>
        <div className="lk-stage ms-stage" {...handlers}>
          <div className="lk-row" style={dx ? { transform: `translateX(${dx}px)`, transition: 'none' } : undefined}>
            {peek(at - 1)}
            <div className="msg ms-card" role="group" aria-roledescription="slide"
              aria-label={words.own ? 'Your own words' : `${VOICE[voices[at]] || voices[at]}, ${at + 1} of ${voices.length}`} data-message>{words.body}</div>
            {peek(at + 1)}
          </div>
        </div>
        {words.own
          ? <p className="lk-name" aria-live="polite" data-style-name><span data-own-words>Your own words</span></p>
          : <p className="lk-name" aria-live="polite" data-style-name>{VOICE[voices[at]] || voices[at]}<span className="ms-of"> · {at + 1} of {voices.length}</span></p>}
        <div className="lk-nav">
          <button className="lk-arrow" aria-label="Previous style" disabled={at === 0} onClick={() => step(-1)}>‹</button>
          <span className="lk-dots" aria-hidden="true" data-style-dots>
            {voices.map((v, i) => <span key={v} className={'lk-dot' + (!words.own && i === at ? ' on' : '')} />)}
          </span>
          <button className="lk-arrow" aria-label="Next style" disabled={at === voices.length - 1} onClick={() => step(1)}>›</button>
        </div>
        <div className="lk-menus ms-menus">
          <Menu label="Style" data="data-style-menu" options={styles} value={words.own ? null : voices[at]} none="Your own words" onPick={pick} />
        </div>
      </section>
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
