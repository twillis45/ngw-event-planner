// YOUR INVITE, step 1 (owner, 11/25/2026: "start the invite and send
// flow"). Pushed from Guests. Step 4 of G2c-2b (owner, 11/28/2026, UX_12 §8a)
// added Copy the invite, What went out (InviteSheets.jsx) and the guests added
// after it went out with the button that invites only them (lib/guestRows
// lateInvite).
// PREVIEW FIRST (owner-approved invite renders, frames 1, 2 and 7a, 12/4/2026).
// Measured at 390 on main: the page guests open started 774px down, under the
// voices, the words and the rules. Now:
//   - what holds the invite, when anything does, each fact fixed in its own row
//     (lib/inviteGaps, the same check hostv2 runs before any invite leaves). A
//     suggested hour is confirmed with one tap, "That's right" (it took 5
//     through two Date & time screens); the day and the place open the shell's
//     own sheets, whose rules v4 does not copy;
//   - the page they open, 240px high; a tap opens its design;
//   - Message, Rules and Design, one row each with its answer. The words, the
//     voices and "Replace your edits?" live on Message (InviteMessagePage); the
//     rules on Rules (InviteRulesPage, lib/inviteRules, their one home);
//   - Copy the invite and What went out;
//   - one button: Send. While anything is missing it is off, and the reason is
//     said above it.
// The words sent are always what Message shows: her own edit while it stands,
// else the saved voice's words, else As written from the facts.
import { useMemo, useState } from 'react';
import { shareWords } from '@app/lib/shareWords';
import { inviteGaps } from '@app/lib/inviteGaps';
import { draftInvite } from '@app/lib/doItForMe';
import { LINK_PLACEHOLDER, savedInviteDraft, sentSummary } from '@app/lib/inviteMessageDraft';
import { eventStartTimePatch } from '@app/lib/eventDates';
import { clock12 } from '@app/lib/clock';
import { rulesSummary } from '@app/lib/inviteRules';
import { typedPlaceEdit, isRealPlace } from '@app/lib/typedPlaceEdit';
import { inviteStyleLabel } from '@app/lib/inviteTone';
import { lateInvite } from '@app/lib/guestRows';
import { routeLine } from '@app/lib/inviteBatch';
import { isPlaceholderName } from '@app/lib/outwardReady';
import { unnamedStays, stayNameIsOwn } from '@app/lib/stayNames';
import { WordsSheet, CopySheet, SentSheet, GapRows } from './InviteSheets.jsx';
import SendSheet from './SendSheet.jsx';
import InvitePreview from './InvitePreview.jsx';
import { readProfile } from './sendKit.jsx';
import { useKitHost } from './kitHost.js';

const chev = <svg className="gk-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>;
export const VOICE = { 'as-written': 'As written', tighter: 'Tighter', warmer: 'Warmer', playful: 'Playful', formal: 'Formal' };
// The order a missing fact is fixed in: the first is the lit button.
const FIX_ORDER = ['date', 'time', 'place', 'address', 'name', 'stays'];

/** The words the invite sends: her own edit while it stands; else the picked voice
 *  (As written until she picks one), written from the facts as they are now. */
export function inviteWords(ev, profile, pick) {
  const saved = savedInviteDraft(ev);
  const voice = pick || (saved && saved.voice) || 'as-written';
  if (saved && saved.edited && saved.body) return { body: saved.body, voice: saved.voice || 'as-written', own: true };
  let body = '';
  try { body = draftInvite(ev, profile, { rsvpUrl: LINK_PLACEHOLDER, voice }).body || ''; } catch { body = ''; }
  return { body, voice, own: false };
}

export default function InvitePage({ ev, save, nav, status, onDesign, onMessage, onRules, openSheet = null }) {
  const host = useKitHost();
  // EACH RENTAL NAMED (owner, 12/2/2026): guests choose "Where would you rather
  // stay?" from these names, so a generic "Airbnb listing" holds the send too.
  const unnamed = unnamedStays(ev);
  const gaps = [...inviteGaps(ev), ...(unnamed.length ? ['stays'] : [])];
  // THE NAME IS SET HERE (live check, 11/29/2026): a plan made through Create
  // is named after its type ("Thanksgiving Hosting"), which the gate counts as
  // missing.
  const [name, setName] = useState('');
  const nameIsReal = !!name.trim() && !isPlaceholderName({ ...ev, name: name.trim() });
  const saveName = () => { if (nameIsReal) { save({ patch: { name: name.trim() }, msg: 'Named “' + name.trim() + '”.' }); setName(''); } };
  // THE PLACE IS SET HERE (renders frame 2, 12/4/2026): typed in its row and saved
  // through lib/typedPlaceEdit, the rule hostv2's Venue capture uses. A lookup
  // (a picked address with its ZIP) stays in the shell's Venue sheet.
  const [place, setPlace] = useState('');
  const savePlace = () => { const ed = typedPlaceEdit(ev, place); if (!ed.error) { save(ed); setPlace(''); } };
  const [stayNames, setStayNames] = useState({});
  const stayNameOk = (id) => stayNameIsOwn(ev, id, stayNames[id]);
  const saveStayName = (u) => {
    if (!stayNameOk(u.id)) return;
    const v = String(stayNames[u.id]).trim();
    save({ patch: { lodgingOptions: (ev.lodgingOptions || []).filter(Boolean).map((o, i) => (String(o.id || `lodge-${i + 1}`) === u.id ? { ...o, label: v } : o)) }, msg: 'Named rental ' + u.n + ' “' + v + '”.' });
    setStayNames((m) => { const next = { ...m }; delete next[u.id]; return next; });
  };
  const late = lateInvite(ev);
  // The send sheet's title, fixed when it opens (audit F-10). null: closed.
  // openSheet: the shell opened this page on one of its sheets (one invite path,
  // owner report 12/2/2026): the send (only once nothing is missing), the words,
  // the copy, what went out.
  const [sending, setSending] = useState(() => (openSheet === 'send' && !gaps.length ? (late ? late.label : 'Send the invite') : null));
  const [sheet, setSheet] = useState(() => (openSheet === 'sent' ? (ev.invitesSentMessage ? 'sent' : null) : openSheet === 'words' || openSheet === 'copy' ? openSheet : null));
  const profile = useMemo(readProfile, []);
  const words = useMemo(() => inviteWords(ev, profile), [ev, profile]);
  const subject = useMemo(() => { try { return draftInvite(ev, profile, { voice: words.voice }).subject || shareWords(ev).title; } catch { return shareWords(ev).title; } }, [ev, profile, words.voice]);
  const wentOut = sentSummary(ev);

  // Each missing fact's own fix, in its row. The first is lit; the rest are outlined.
  const suggested = gaps.includes('time') && String(ev.startTime || '').trim();
  const first = FIX_ORDER.find((k) => gaps.includes(k));
  const cls = (k) => (k === first ? 'primary gk-fixbtn' : 'gk-alt');
  const toApp = <a className="link" href="../hostv2/">Set it in the current app</a>;
  const fix = (k) => {
    if (k === 'time' && suggested) return (<>
      <p className="fine" data-time-suggested>We suggested {clock12(ev.startTime)}. Guests won’t see an hour until you say it’s right.</p>
      <button className={cls('time')} data-time-confirm onClick={() => save({ patch: eventStartTimePatch(ev, { confirm: true }), msg: 'Time confirmed: ' + clock12(ev.startTime) + '.' })}>That’s right</button>
      {host && host.date ? <button className="gk-alt" data-time-change onClick={host.date}>Change</button> : toApp}
    </>);
    if (k === 'date' || k === 'time') {
      if (k === 'time' && gaps.includes('date')) return null;   // one button sets both
      return host && host.date ? <button className={cls(k)} data-set-day onClick={host.date}>{gaps.includes('date') ? 'Set the day and time' : 'Set the time'}</button> : toApp;
    }
    if (k === 'place') return (<>
      <div className="addrow" data-place-it>
        <input className="gk-field" aria-label="Where it is" placeholder="Street and city, or the place’s name" value={place}
          onChange={(e) => setPlace(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') savePlace(); }} />
        {place.trim() && <button className={cls('place')} data-place-save disabled={!isRealPlace(place)} onClick={savePlace}>Save</button>}
      </div>
      {host && host.venue ? <button className="link" data-set-place onClick={host.venue}>Look it up</button> : null}
    </>);
    if (k === 'address') {
      if (gaps.includes('place')) return null;
      return host && host.venue ? <button className={cls(k)} data-set-place onClick={host.venue}>Add the street address</button> : toApp;
    }
    if (k === 'name') return (<>
      <div className="addrow" data-name-it>
        <input className="gk-field" id="eventname" aria-label="The event’s name" placeholder="Name it, like “Thanksgiving at ours”" value={name}
          onChange={(e) => setName(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') saveName(); }} />
        {name.trim() && <button className={cls('name')} data-name-it-go disabled={!nameIsReal} onClick={saveName}>Save</button>}
      </div>
      {name.trim() && !nameIsReal && <p className="fine warn" data-name-plain>Give it its own name, not just the kind of event.</p>}
    </>);
    if (k === 'stays') return (<>
      <p className="fine" data-stays-why>Guests pick where they’d rather stay by these names.</p>
      {unnamed.map((u) => {
        const typed = String(stayNames[u.id] || '').trim();
        return (
          <div key={u.id} data-stay-name={u.id}>
            <p className="fine" style={{ margin: '10px 0 4px' }}>Rental {u.n}{/^https:\/\//i.test(u.url) && <>{' · '}<a className="link" href={u.url} target="_blank" rel="noopener noreferrer">Open the listing ↗</a></>}</p>
            <div className="addrow">
              <input className="gk-field" aria-label={'A name for rental ' + u.n} placeholder="Like “Cottage by the lake”"
                value={stayNames[u.id] || ''} onChange={(e) => setStayNames((m) => ({ ...m, [u.id]: e.target.value }))}
                onKeyDown={(e) => { if (e.key === 'Enter') saveStayName(u); }} />
              {typed && <button className={cls('stays')} data-name-stays-go disabled={!stayNameOk(u.id)} onClick={() => saveStayName(u)}>Save</button>}
            </div>
            {typed && !stayNameOk(u.id) && <p className="fine warn" data-stay-plain>Give it a name of its own, not the site’s or another rental’s.</p>}
          </div>
        );
      })}
    </>);
    return null;
  };
  const n = gaps.length;

  return (<>
    <main className="view" data-view="invite">
      {nav}
      <section data-invite>
        {status}
        {gaps.length > 0 && (<>
          <h3 className="sh">Before it can go out</h3>
          <div className="grp" data-invite-check><GapRows ev={ev} gaps={gaps} unnamed={unnamed} fix={fix} /></div>
          <p className="fine" data-send-why>{n === 1 ? '1 thing' : n + ' things'} above before it can go out.</p>
        </>)}

        <InvitePreview ev={ev} height={240} note="What guests open. Tap it to change how it looks." onTap={onDesign} />
        <div className="grp" data-invite-rows>
          <button className="row gk-go" data-invite-row="message" onClick={onMessage}><span className="nm">Message<small>{words.own ? 'Your own words' : VOICE[words.voice] || 'As written'}</small></span>{chev}</button>
          <button className="row gk-go" data-invite-row="rules" onClick={onRules}><span className="nm">Rules<small>{rulesSummary(ev)}</small></span>{chev}</button>
          <button className="row gk-go" data-invite-row="design" data-open-design onClick={onDesign}><span className="nm">Design<small>{inviteStyleLabel(ev.inviteStyle)}</small></span>{chev}</button>
        </div>
        {/* In the page, not the bar (Guests audit F-20, owner OK 12/3/2026), and
            under the rows, so the preview stays first. */}
        {!gaps.length && late && <p className="fine" data-late-guests>{late.line}</p>}
        {!late && routeLine(ev) && <p className="fine" data-send-route>{routeLine(ev)}</p>}
        <div className="grp" data-invite-words>
          <div className="row" data-copy-invite><span className="nm">Copy the invite<small>With your reply link in it</small></span><button className="link" onClick={() => setSheet('copy')}>Copy</button></div>
          {wentOut && <button className="row gk-go" data-what-went-out onClick={() => setSheet('sent')}><span className="nm">What went out<small>{wentOut}</small></span>{chev}</button>}
        </div>
      </section>
    </main>
    <div className="action">
      <button className="primary" data-open-send disabled={gaps.length > 0} onClick={() => setSending(late ? late.label : 'Send the invite')}>{late ? late.label : ev.invitesSentAt ? 'Send it again' : 'Send the invite'}</button>
    </div>
    {sheet === 'words' && <WordsSheet ev={ev} body={words.body} voice={words.voice} save={save} gaps={gaps} unnamed={unnamed} onDone={() => setSheet(null)} />}
    {sheet === 'copy' && <CopySheet ev={ev} body={words.body} gaps={gaps} unnamed={unnamed} onDone={() => setSheet(null)} />}
    {sheet === 'sent' && <SentSheet ev={ev} onDone={() => setSheet(null)} />}
    {sending && <SendSheet ev={ev} draft={words.body} subject={subject} voice={words.own ? 'own' : words.voice} hostName={(profile && profile.name) || ''} save={save} onDone={() => setSending(null)} title={sending} />}
  </>);
}
