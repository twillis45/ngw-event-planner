// hostv4 YOUR INVITE, step 1 (owner, 11/25/2026: "start the invite and send
// flow"). Pushed from Guests. Against the feature map's invite page:
//   - Before it can go out: the day, the time guests arrive and the place
//     (lib/inviteGaps, the same check hostv2 runs before any invite leaves);
//   - the message they get, in each voice (lib/doItForMe draftInvite), and
//     "Save this version" (the edit hostv2 saves, lib/inviteMessageDraft);
//   - the rules: plus-ones, kids, mailing addresses, the gift note (lib/guestEdits).
// Step 4 of G2c-2b (owner, 11/28/2026, UX_12 §8a, render screen 4) adds what the
// old Guests sheet's invite card did: Edit the words, Copy the invite, What went
// out (InviteSheets.jsx), the guests added after it went out with the button that
// invites only them (lib/guestRows lateInvite), and an older gift choice kept as
// its own option (lib/guestEdits giftChoices).
// Sending (owner, 11/25/2026: "Use the hostv2 sign-in for sending in hostv4")
// opens the send sheet, which uses the account hostv2 signed in. Until the
// day, the time and the place are set, the one button opens the current app
// to add them: those editors carry rules (a suggested hour is never told to
// guests until the host confirms it) that v4 does not copy.
// HER WORDS STAY HERS (invite audit bug 1, owner-approved 12/4/2026): once she
// has saved her own edit, the message reads as "Your own words" and no voice is
// lit. A voice tap asks "Replace your edits?": "Keep my words" (lit, the
// default) or "Replace". It had shown the saved words only while their voice
// was picked, so another voice dropped them silently and the send used that
// voice. The send always uses what she sees. "Save this version" stays: it
// still keeps a voice's words before any edit.
import { useMemo, useState } from 'react';
import { inviteGaps } from '@app/lib/inviteGaps';
import { draftInvite, inviteVoicesFor } from '@app/lib/doItForMe';
import { LINK_PLACEHOLDER, savedInviteDraft, saveDraftEdit, sentSummary } from '@app/lib/inviteMessageDraft';
import { plusOneEdit, kidsEdit, addressesEdit, giftEdit, giftDetailEdit, giftChoices, GIFT_DETAIL } from '@app/lib/guestEdits';
import { lateInvite } from '@app/lib/guestRows';
import { isPlaceholderName } from '@app/lib/outwardReady';
import { unnamedStays, stayNameIsOwn } from '@app/lib/stayNames';
import { WordsSheet, CopySheet, SentSheet, GapRows } from './InviteSheets.jsx';
import Sheet from './Sheet.jsx';
import SendSheet from './SendSheet.jsx';
import InvitePreview from './InvitePreview.jsx';
import { readProfile } from './sendKit.jsx';
import { useKitHost } from './kitHost.js';

const chev = <svg className="gk-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>;
const VOICE = { 'as-written': 'As written', tighter: 'Tighter', warmer: 'Warmer', playful: 'Playful', formal: 'Formal' };


function Seg({ label, value, options, pick }) {
  return (
    <div className="rule">
      <h3 className="lbl">{label}</h3>
      <div className="seg" role="group" aria-label={label}>
        {options.map(([l, v]) => <button key={l} aria-pressed={value === v} onClick={() => { if (value !== v) pick(v); }}>{l}</button>)}
      </div>
    </div>
  );
}

export default function InvitePage({ ev, save, nav, status, onDesign, openSheet = null }) {
  const host = useKitHost();
  // EACH RENTAL NAMED (owner, 12/2/2026): guests choose "Where would you rather
  // stay?" from these names, so a generic "Airbnb listing" holds the send too.
  const unnamed = unnamedStays(ev);
  const gaps = [...inviteGaps(ev), ...(unnamed.length ? ['stays'] : [])];
  // THE NAME IS SET HERE (live check, 11/29/2026): a plan made through Create
  // is named after its type ("Thanksgiving Hosting"), which the gate counts as
  // missing, and the page had no way to fix it short of leaving Guests.
  const [name, setName] = useState('');
  const nameIsReal = !!name.trim() && !isPlaceholderName({ ...ev, name: name.trim() });
  const saveName = () => { if (nameIsReal) { save({ patch: { name: name.trim() }, msg: 'Named “' + name.trim() + '”.' }); setName(''); } };
  const focusName = () => { const f = document.getElementById('eventname'); if (f) f.focus(); };
  const [stayNames, setStayNames] = useState({});
  const stayNameOk = (id) => stayNameIsOwn(ev, id, stayNames[id]);
  const saveStayName = (u) => {
    if (!stayNameOk(u.id)) return;
    const v = String(stayNames[u.id]).trim();
    save({ patch: { lodgingOptions: (ev.lodgingOptions || []).filter(Boolean).map((o, i) => (String(o.id || `lodge-${i + 1}`) === u.id ? { ...o, label: v } : o)) }, msg: 'Named rental ' + u.n + ' “' + v + '”.' });
    setStayNames((m) => { const next = { ...m }; delete next[u.id]; return next; });
  };
  const focusStay = () => { const f = document.querySelector('[data-stay-name] input'); if (f) f.focus(); };
  const saved = savedInviteDraft(ev);
  const voices = useMemo(() => { try { return inviteVoicesFor(ev); } catch { return ['as-written']; } }, [ev]);
  const [voice, setVoice] = useState(() => (saved && voices.includes(saved.voice) ? saved.voice : 'as-written'));
  // Guests added after the invite went out (lib/guestRows lateInvite): the
  // button invites only them, and the send sheet is titled the same (audit F-10).
  const late = lateInvite(ev);
  // The send sheet's title, fixed when it opens (audit F-10): its own sends make
  // the rest "late", and the title must not change under her. null: closed.
  // openSheet: the shell opened this page on one of its sheets (?parts=new): "What
  // went out", and every hostv2 invite door (one invite path, owner report
  // 12/2/2026): the send sheet (only once nothing is missing, as its button),
  // the words, the copy.
  const [sending, setSending] = useState(() => (openSheet === 'send' && !gaps.length ? (late ? late.label : 'Send the invite') : null));
  const [sheet, setSheet] = useState(() => (openSheet === 'sent' ? (ev.invitesSentMessage ? 'sent' : null) : openSheet === 'words' || openSheet === 'copy' ? openSheet : null)); // words | copy | sent
  const profile = useMemo(readProfile, []);
  const subject = useMemo(() => { try { return draftInvite(ev, profile, { voice }).subject || 'You’re invited'; } catch { return 'You’re invited'; } }, [ev, profile, voice]);
  // Her own edit, while it stands, is the message whatever voice was last picked.
  const ownWords = !!(saved && saved.edited);
  // A voice tapped over her own words waits on "Replace your edits?"; null: not asking.
  const [asking, setAsking] = useState(null);
  const pickVoice = (v) => { if (ownWords) setAsking(v); else setVoice(v); };
  const replaceWith = (v) => {
    setAsking(null); setVoice(v);
    save({ patch: { inviteMessageDraft: null }, msg: 'Your edits were replaced with the ' + (VOICE[v] || v) + ' version. Nothing was sent.' });
  };
  // The words: her own edit; else her saved version when it is the voice shown; else this voice written from the facts.
  const body = useMemo(() => {
    if (saved && (saved.edited || saved.voice === voice)) return saved.body;
    try { return draftInvite(ev, profile, { rsvpUrl: LINK_PLACEHOLDER, voice }).body || ''; } catch { return ''; }
  }, [ev, voice, saved, profile]);
  const isSaved = !!saved && (saved.edited || saved.voice === voice) && saved.body === body;
  const gift = (ev.giftWish && ev.giftWish.mode) || null;
  const wentOut = sentSummary(ev);

  return (<>
    <main className="view" data-view="invite">
      {nav}
      <section data-invite>
        {status}
        {/* Under the title, not in the bar (Guests audit F-20, owner OK 12/3/2026):
            a tablet pins .action into the pane's top bar, and the sentence ran
            across it beside the title. The bar keeps the button alone. */}
        {!gaps.length && late && <p className="fine" data-late-guests>{late.line}</p>}
        {gaps.length > 0 && (<>
          <h3 className="sh">Before it can go out</h3>
          <div className="grp" data-invite-check><GapRows ev={ev} gaps={gaps} unnamed={unnamed} /></div>
          {gaps.includes('name') && (
            <div className="addrow" data-name-it>
              <input className="gk-field" id="eventname" aria-label="The event’s name" placeholder="Name it, like “Thanksgiving at ours”" value={name}
                onChange={(e) => setName(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') saveName(); }} />
              {name.trim() && <button className="link" disabled={!nameIsReal} onClick={saveName}>Save</button>}
            </div>
          )}
          {gaps.includes('name') && name.trim() && !nameIsReal && <p className="fine warn" data-name-plain>Give it its own name, not just the kind of event.</p>}
          {unnamed.length > 0 && (<>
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
                    {typed && <button className="link" disabled={!stayNameOk(u.id)} onClick={() => saveStayName(u)}>Save</button>}
                  </div>
                  {typed && !stayNameOk(u.id) && <p className="fine warn" data-stay-plain>Give it a name of its own, not the site’s or another rental’s.</p>}
                </div>
              );
            })}
          </>)}
          {host && host.date && host.venue ? null : <p className="fine">Add these in the current app for now. <a className="link" href="../hostv2/">Open the current app</a></p>}
        </>)}

        <h3 className="sh">The message they get</h3>
        <div className="seg voices" role="group" aria-label="How it sounds">
          {voices.map((v) => <button key={v} aria-pressed={!ownWords && voice === v} onClick={() => pickVoice(v)}>{VOICE[v] || v}</button>)}
        </div>
        {ownWords && <p className="fine" data-own-words>Your own words</p>}
        <div className="msg" data-message>{body}</div>
        <p className="fine saveline">The reply link goes in when it’s sent.
          {isSaved ? <span className="okline" data-draft-saved>Saved.</span>
            : <button className="link gk-save" onClick={() => save(saveDraftEdit({ body, voice, edited: false, line: String(ev.deckLine || '').trim(), now: new Date().toISOString() }))}>Save this version</button>}
        </p>
        <div className="grp" data-invite-words>
          <button className="row gk-go" data-edit-words onClick={() => setSheet('words')}><span className="nm">Edit the words</span>{chev}</button>
          <div className="row" data-copy-invite><span className="nm">Copy the invite<small>With your reply link in it</small></span><button className="link" onClick={() => setSheet('copy')}>Copy</button></div>
          {wentOut && <button className="row gk-go" data-what-went-out onClick={() => setSheet('sent')}><span className="nm">What went out<small>{wentOut}</small></span>{chev}</button>}
        </div>

        <h3 className="sh">The page they open</h3>
        <InvitePreview ev={ev} />
        <div className="grp"><button className="row gk-go" data-open-design onClick={onDesign}><span className="nm">Design this page<small>Layout, your message, who it’s from, colors</small></span>{chev}</button></div>

        <h3 className="sh">Rules</h3>
        <Seg label="Plus-ones" value={ev.plusOnePolicy || null} options={[['Welcome', 'plus_one_ok'], ['Not this time', 'no_plus_ones']]} pick={(v) => save(plusOneEdit(v))} />
        <Seg label="Kids" value={ev.kidsPolicy || null} options={[['Welcome', 'kids_welcome'], ['Adults only', 'adults_only']]} pick={(v) => save(kidsEdit(v))} />
        <Seg label="Ask for mailing addresses" value={!!ev.collectAddresses} options={[['Yes', true], ['No', false]]} pick={(v) => save(addressesEdit(v))} />
        <Seg label="Gifts" value={gift} options={giftChoices(gift)} pick={(v) => save(giftEdit(ev, v))} />
        {gift && gift !== 'no_gifts' && (
          <input key={gift} className="gk-field" aria-label={gift === 'registry' ? 'Registry link' : 'Gift note detail'} placeholder={GIFT_DETAIL[gift] || ''} defaultValue={(ev.giftWish && ev.giftWish.detail) || ''}
            onBlur={(e) => { if (e.target.value !== ((ev.giftWish && ev.giftWish.detail) || '')) save(giftDetailEdit(ev, e.target.value.trim())); }} />
        )}
        <p className="fine">The reply page follows these.</p>
      </section>
    </main>
    <div className="action">{gaps.length
      ? (host && host.date && host.venue
        ? (gaps.every((g) => g === 'name' || g === 'stays')
          ? (gaps.includes('name')
            ? <button className="primary" data-name-it-go onClick={focusName}>Name your event</button>
            : <button className="primary" data-name-stays-go onClick={focusStay}>{unnamed.length === 1 ? 'Name your rental' : 'Name your rentals'}</button>)
          : <button className="primary" onClick={(gaps.includes('date') || gaps.includes('time')) ? host.date : host.venue}>{(gaps.includes('date') || gaps.includes('time')) ? 'Set the day and time' : 'Set where it is'}</button>)
        : <a className="primary" href="../hostv2/">Add what’s missing in the current app</a>)
      : (<>
        <button className="primary" data-open-send onClick={() => setSending(late ? late.label : 'Send the invite')}>{late ? late.label : ev.invitesSentAt ? 'Send it again' : 'Send the invite'}</button>
      </>)}</div>
    {sheet === 'words' && <WordsSheet ev={ev} body={body} voice={voice} save={save} gaps={gaps} unnamed={unnamed} onDone={() => setSheet(null)} />}
    {sheet === 'copy' && <CopySheet ev={ev} body={body} gaps={gaps} unnamed={unnamed} onDone={() => setSheet(null)} />}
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
    {sheet === 'sent' && <SentSheet ev={ev} onDone={() => setSheet(null)} />}
    {sending && <SendSheet ev={ev} draft={body} subject={subject} voice={ownWords ? 'own' : voice} hostName={(profile && profile.name) || ''} save={save} onDone={() => setSending(null)} title={sending} />}
  </>);
}
