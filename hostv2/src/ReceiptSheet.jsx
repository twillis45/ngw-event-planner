// ReceiptSheet — "Add the receipt total" (owner designs R2 and R6, 12/5/2026).
//
// A phone sheet (UX_12: a grabber and Done, a swipe down closes it, Done keeps
// what she typed as a draft) or, on an iPad's three panes, the detail pane
// (UX_13: "Save receipt" at the right of the pane's top bar, Cancel beside it).
// The same fields and figures in both: the total (decimal pad, Done key,
// focused on open), "Includes tax and any coupons.", a switch for the part that
// wasn't for the party, "For the party $X", the lines she typed (kept), and the
// rest shared live across this run's lines by lib/shoppingSpent receiptSplit,
// the one rule the save uses. One lit "Save receipt". Solo host: no payer yet.
// The draft lives in the shell, so it survives the sheet closing.
//
// "Read from a photo" (12/8/2026): a model reads a photo of the receipt on the
// server and the reading is a DRAFT. It fills the total and the store only where
// she has not typed (lib/receiptPhoto applyReceiptRead, the one rule), says so in
// one line, and lists what the photo showed to check against, read-only. Save
// still reads the Total FIELD above, which she can edit; the raw reading is never
// what is saved. Not matched to shopping lines yet. Only offered when the app has
// a server to ask (isAiProxyConfigured); without it the sheet is exactly as before. "Read from a photo" shows
// only when GET /api/ai/status says receipt_parse (asked once a session); otherwise only "Keep a photo" is offered.
// Before the first photo the sheet says reading sends it to Anthropic and that we keep it only if she does.
//
// The photo is KEPT with the receipt unless she turns that off before it goes up
// (owner, 12/8/2026): a shrunk copy, no EXIF, in private storage; the receipt holds
// only its path (draft.photo). She sees it as a small thumbnail, "Kept with this
// receipt", with Remove photo, and can view it larger. "Keep a photo only" adds one
// with no read. If it can't be kept, one sentence says why and the receipt still
// saves without it. Private to the people hosting this plan (the server checks
// that on every view).
import { useEffect, useRef, useState } from 'react';
import PhotoViewer from './PhotoViewer.jsx';
import useSwipeToClose from '@app/guestsKit/useSwipeToClose';
import { receiptSplit, receiptLines, shoppingLineCost } from '@app/lib/shoppingSpent';
import { formatCurrency as fmt } from '@app/lib/currency';
import { parseReceiptPhoto, isAiProxyConfigured, receiptReadAvailable } from '@app/lib/aiProxy';
import { shrinkPhoto, readingFrom, applyReceiptRead, holdClashingTotal, readNote, photoTotalState, checkNote, linesDisagree, totalText, photoFileFromUrl } from '@app/lib/receiptPhoto';
import { graceSentence } from '@app/lib/receiptRetention';
import { neuOn } from './neuMode.js';
import { keepReceiptPhoto, receiptPhotoUrl, removeReceiptPhoto } from '@app/lib/receiptPhotoKeep';

// RP6b: two of the reader's messages are reworded in the depth look. Everything else is shown as the lib or server said it.
const NEU_WORDS = {
  'We couldn’t reach the reader. Check your connection, or type the total.': 'Reading needs a connection. Photos aren’t read later, so type the total now.',
  'You’re going a bit fast. Wait a moment and try again.': 'You’re going a bit fast. Wait a moment and try again, or type the total.',
};
// ASSUMPTION (reviewers 12/13/2026; OWNER RULING open): the screen says what the backend does. backend/app/routers/receipt_photos.py
// lets the plan's studio members and a claimed co-host of this plan view the photo (test_who_can_read_it_is_who_can_read_the_plan);
// the owner rule says only the people hosting it. This is the copy made true; who can see it was NOT changed.
const WHO_SEES_NEU_PHRASE = 'the people hosting this plan and your studio’s members';
const WHO_SEES_NEU = 'The people hosting this plan and your studio’s members can see it.';
const nameOf = (it) => (it && (it.short || it.item)) || 'Item';
const items = (n) => n + (n === 1 ? ' item' : ' items');

export default function ReceiptSheet({ event, plan, draft, onChange, onSave, onDone, onCancel, pane = false, eventId = null }) {
  const neu = neuOn(typeof window !== 'undefined' ? window.location.search : '');   // the depth look (?neu=1); off, this is the sheet as it was
  const [hideDetails, setHideDetails] = useState(false);
  const root = useRef(null);
  const [touched, setTouched] = useState(false);
  const [reading, setReading] = useState(false); // false, 'read' or 'keep'
  const [keepErr, setKeepErr] = useState('');
  const [shot, setShot] = useState({ path: null, url: null, err: '' }); // the signed URL of draft.photo
  const [viewing, setViewing] = useState(false);
  const [pick, setPick] = useState(null);       // RP5: 'mine' or 'photo', only once she taps (or types) after a clashing reading
  const [mineHint, setMineHint] = useState(false); // Keep mine tapped with the field blank
  const clashRef = useRef(null);
  const errRef = useRef(null);
  const [readOk, setReadOk] = useState(false); // the server says it can read a photo (one /api/ai/status per session)
  // F-2 (reviewer 12/13/2026): no mode until a labeled button sets one, so the bare file input can never start a read. One chosen file serves one tap.
  const modeRef = useRef(null);
  const againRef = useRef(false);   // F-1: Read again is opening the kept photo; a second tap before the read starts is ignored
  const genRef = useRef(0);         // F-4: counts photo removals; a Read again begun before one is dropped
  const [readErr, setReadErr] = useState('');
  const fileRef = useRef(null);
  const abortRef = useRef(null);
  const draftRef = useRef(draft); draftRef.current = draft; // what she has typed NOW, when a read comes back
  const swipe = useSwipeToClose(onDone, '.rs-grabber, .rs-head');
  const title = draft.store ? draft.store + ' receipt' : 'Your receipt';
  const opts = { lineIds: draft.lineIds, notForParty: draft.notOn ? draft.not : 0, receiptId: draft.receiptId };
  const r = receiptSplit(event, plan, draft.total, opts);
  const scope = receiptLines(event, plan, opts);
  const ok = r.ids.length > 0;
  const est = scope.lines.reduce((t, it) => t + shoppingLineCost(it), 0);

  // Escape closes this, not the list under it; Tab stays inside it.
  useEffect(() => {
    const onKey = (e) => {
      // The photo viewer opens over this sheet and closes itself on Escape; this must not close under it.
      if (e.key === 'Escape' && document.querySelector('[data-photo-viewer]')) return;
      if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); (pane ? onCancel : onDone)(); return; }
      if (e.key !== 'Tab' || !root.current) return;
      const nodes = [...root.current.querySelectorAll('button:not(:disabled), input:not(:disabled):not([type="file"])')];
      if (!nodes.length) return;
      e.stopPropagation();
      const first = nodes[0]; const last = nodes[nodes.length - 1]; const a = document.activeElement;
      if (!root.current.contains(a)) { e.preventDefault(); first.focus(); }
      else if (!e.shiftKey && a === last) { e.preventDefault(); first.focus(); }
      else if (e.shiftKey && a === first) { e.preventDefault(); last.focus(); }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [pane, onCancel, onDone]);

  // The clash card and the failed-read card are the point of a read that needs her; bring each into view above the pinned Save bar when it appears.
  const clashKey = neu && draft.read && linesDisagree(draft.read) ? draft.read : null;
  useEffect(() => { if (clashKey && clashRef.current && clashRef.current.scrollIntoView) clashRef.current.scrollIntoView({ block: 'start' }); }, [clashKey]);
  useEffect(() => { if (readErr && errRef.current && errRef.current.scrollIntoView) errRef.current.scrollIntoView({ block: 'start' }); }, [readErr]);
  useEffect(() => { let live = true; receiptReadAvailable().then((v) => { if (live) setReadOk(v === true); }); return () => { live = false; }; }, []);
  // Closing the sheet stops a read in flight; the draft stays.
  useEffect(() => () => { if (abortRef.current) abortRef.current.abort(); }, []);
  const keepOn = draft.keep !== false;                      // her choice, before the photo goes up; on by default
  const choose = (mode) => { modeRef.current = mode; if (fileRef.current) fileRef.current.click(); };
  const addPhoto = (e) => {
    const file = e.target.files && e.target.files[0];
    e.target.value = ''; // the same photo can be chosen again
    const mode = modeRef.current;
    modeRef.current = null;
    if (file && mode) processPhoto(file, mode);
  };
  // mode: 'read' (a model reads it), 'keep' (kept as it is) or 'again' (the photo already kept is read once more; nothing new is kept).
  const processPhoto = async (file, mode) => {
    const keep = mode === 'keep' || (mode !== 'again' && draftRef.current.keep !== false);
    const ctl = new AbortController();
    abortRef.current = ctl;
    setReadErr(''); setKeepErr(''); setReading(mode);
    try {
      const { base64, mediaType, blob } = await shrinkPhoto(file);
      if (ctl.signal.aborted) return;
      // The photo is attached to the draft the moment its upload finishes, whatever the read does
      // after: a slow, failed or cancelled read must not strand a photo that is already kept.
      const keeping = keep ? keepReceiptPhoto(eventId, blob, { signal: ctl.signal }).then((path) => {
        if (ctl.signal.aborted) return;
        const old = draftRef.current.photo;                 // a photo of this draft that was never saved goes now
        if (old && old !== draftRef.current.photoSaved) removeReceiptPhoto(eventId, old);
        onChange({ photo: path });
      }, (err) => { if (!ctl.signal.aborted && !(err && err.name === 'AbortError')) setKeepErr(err.message); }) : null;
      const readingIt = mode === 'read' || mode === 'again'
        ? parseReceiptPhoto({ base64, mediaType, signal: ctl.signal }).then((data) => ({ data }), (err) => ({ err })) : null;
      const [, r] = await Promise.all([keeping, readingIt]);
      if (ctl.signal.aborted) return;
      if (r && r.data) {
        const found = readingFrom(r.data);
        if (found) {
          const applied = applyReceiptRead({ ...draftRef.current }, found);
          // ASSUMPTION (reviewers 12/13/2026, RP5): in the depth look a reading whose lines disagree with its total is
          // not put into a blank Total; the clash card shows both figures and she picks. Her typed total is untouched either way.
          onChange(neu ? holdClashingTotal(draftRef.current, applied.patch, found) : applied.patch);
          setPick(null); setMineHint(false);
        }
        else setReadErr('We couldn’t read a total from that photo. You can still type the total.');
      } else if (r && r.err && r.err.name !== 'AbortError') setReadErr(r.err.message || 'We couldn’t read that photo. You can still type the total.');
    } catch (err) {
      if (!ctl.signal.aborted && !(err && err.name === 'AbortError')) setReadErr(err && err.message ? err.message : 'We couldn’t read that photo. You can still type the total.');
    } finally {
      if (abortRef.current === ctl) { abortRef.current = null; setReading(false); }
    }
  };
  // RP3 "Read again": the kept photo is fetched through its signed link and read once more. Only on her tap.
  const readAgain = async () => {
    if (!shot.url || againRef.current || abortRef.current) return;   // F-1: the guard is set before the first await
    againRef.current = true;
    const gen = genRef.current;
    let file;
    try {
      file = await photoFileFromUrl(shot.url);
    } catch { againRef.current = false; if (gen === genRef.current) setReadErr('We couldn’t open the kept photo to read it again. Replace the photo, or type the total.'); return; }
    againRef.current = false;
    if (gen !== genRef.current) return;                              // F-4: the photo was removed while it was being opened
    processPhoto(file, 'again');
  };
  const stopReading = () => { if (abortRef.current) abortRef.current.abort(); abortRef.current = null; setReading(false); };
  // Her photo, through a signed URL that lasts minutes; asked again when it runs out.
  const showPhoto = (path) => {
    if (!path) { setShot({ path: null, url: null, err: '' }); return Promise.resolve(); }
    return receiptPhotoUrl(eventId, path).then((u) => setShot({ path, url: u.url, err: '' }),
      (err) => setShot({ path, url: null, err: err.message }));
  };
  useEffect(() => { showPhoto(draft.photo); }, [draft.photo, eventId]); // eslint-disable-line react-hooks/exhaustive-deps
  // Remove photo keeps the receipt. A photo of this draft that was never saved is deleted now;
  // one already on the saved receipt is deleted when she saves (so Cancel leaves it as it was).
  const removePhoto = async () => {
    const path = draft.photo;
    if (!path) return;
    genRef.current += 1;                                  // F-4: a read of this photo that is still out is dropped, not applied
    if (reading === 'read' || reading === 'again') stopReading();
    setKeepErr('');
    if (path !== draft.photoSaved && !(await removeReceiptPhoto(eventId, path))) { setKeepErr('We couldn’t remove the photo. Try again.'); return; }
    setViewing(false); onChange({ photo: null });
  };
  const set = (k) => (e) => onChange({ [k]: e.target.value });
  // Typing a total while the photo's figures disagree is her pick of her own (or, if it equals the photo's, of the photo's).
  const typeTotal = (e) => {
    const v = e.target.value;
    onChange({ total: v });
    if (neu && seen && linesDisagree(seen)) { const st = photoTotalState(v, seen); setPick(st === 'blank' ? null : st === 'same' ? 'photo' : 'mine'); setMineHint(false); }
  };
  const enter = (e) => { if (e.key === 'Enter') { e.preventDefault(); setTouched(true); e.currentTarget.blur(); } };
  const save = (
    <button type="button" className="cta rs-save" disabled={!ok} onClick={onSave}>Save receipt</button>
  );
  const kept = scope.kept;
  // ASSUMPTION (owner item, default): a receipt that is already saved is not "Draft, not saved"; it says what is true of a reading.
  // F-3 (reviewer 12/13/2026): "Read from the photo" only when a photo was read in this draft; a saved receipt does not keep a reading, so a reopened one just says it is saved.
  const seen = draft.read || null;
  const draftTag = draft.receiptId ? (seen ? 'Read from the photo, check it' : 'Saved receipt') : 'Draft, not saved';
  const tstate = photoTotalState(draft.total, seen);
  const cNote = checkNote(seen);
  // RP3: where the total in the field came from. A reading that filled it is "the photo's total"; only her own typing is "the total you typed".
  // ASSUMPTION: the board's line says "Matches the total you typed." even when the read filled it; changed in the depth look.
  const fromRead = !!(seen && seen.filled && seen.filled.total != null && String(draft.total) === String(seen.filled.total));
  const canAsk = isAiProxyConfigured();
  // RP5: the photo's own lines and total disagree. Both are shown with the party shares each would give; she picks.
  // ASSUMPTION (owner item 1, RP8 precedence): her typed or confirmed total always wins. Nothing here changes the field
  // unless she taps "Use the photo’s total"; the read value is a draft shown beside hers. With a blank field the reading's
  // total is not filled in at all (holdClashingTotal), so Save stays unlit until she picks one.
  const clash = neu && seen ? linesDisagree(seen) : null;
  const shareOf = (amt) => { const x = receiptSplit(event, plan, amt, opts); return x.ids.length ? x : null; };
  const mine = clash && tstate !== 'blank' ? shareOf(draft.total) : null;
  const theirs = clash ? shareOf(seen.total) : null;
  const shareCol = (label, x, total) => (
    <div className="neu-rs-col" data-neu-rs-col={label}>
      <b className="neu-rs-col-h">{label}</b>
      <div className="rs-row"><span className="rs-n">Total</span><span className="rs-amt">{fmt(total)}</span></div>
      <div className="rs-row"><span className="rs-n">Party</span><span className="rs-amt">{fmt(x.forParty)}</span></div>
      {x.ids.map((id) => { const it = scope.lines.find((l) => l.id === id); return it ? (
        <div className="rs-row" key={id}><span className="rs-n">{nameOf(it)}</span><span className="rs-amt">{fmt(x.patch.foodLocked[id])}</span></div>) : null; })}
    </div>
  );
  const minePressed = pick === 'mine';
  const photoPressed = pick === 'photo' || (pick == null && tstate === 'same');   // before she picks, only a field that already equals the photo's shows it
  const clashCard = clash ? (
    <section className="neu-rs-clash" data-neu-rs-clash ref={clashRef}>
      <p className="rs-note rs-differs">{'The photo’s lines add up to ' + fmt(clash.lines) + ', but its total says ' + fmt(clash.total) + '.'}</p>
      <div className="neu-rs-picks">
        <button type="button" className="mini rs-read" data-neu-rs-keep-mine aria-pressed={minePressed ? 'true' : 'false'}
          onClick={() => { if (tstate === 'blank') setMineHint(true); else { setPick('mine'); setMineHint(false); } }}>Keep mine</button>
        <button type="button" className="mini rs-read" data-neu-rs-use-photo aria-pressed={photoPressed ? 'true' : 'false'}
          onClick={() => { onChange({ total: totalText(seen.total) }); setPick('photo'); setMineHint(false); }}>Use the photo’s total</button>
      </div>
      {mineHint && tstate === 'blank' ? <p className="rs-note" role="status" data-neu-rs-mine-hint>Type the total to keep yours</p> : null}
      <div className="neu-rs-cols">
        {mine && tstate !== 'same' ? shareCol('Mine', mine, mine.total) : null}
        {theirs ? shareCol('Photo’s', theirs, seen.total) : null}
      </div>
      <p className="fine rs-fine">These are party shares by your estimates, not the photo’s lines. Save uses the total in the field above.</p>
    </section>
  ) : null;
  // The kept photo, its larger view and the messages stay available even on a run with nothing
  // checked off (no lines to share a total across), so a photo she kept can always be seen and removed.
  const keptRow = draft.photo ? (
    <div className="rs-kept" data-rs-photo-kept>
      <button type="button" className="rs-thumb" data-rs-thumb aria-label="View the receipt photo larger" disabled={!shot.url} onClick={() => setViewing(true)}>
        {shot.url ? <img src={shot.url} alt="" draggable="false" /> : null}
      </button>
      <span className="rs-kept-t">
        <b>Kept with this receipt</b>
        <span className="rs-est">{shot.err || (neu ? WHO_SEES_NEU : 'Only the people hosting this plan can see it.')}</span>
      </span>
      <button type="button" className="mini rs-read" data-rs-photo-remove onClick={removePhoto}>Remove photo</button>
      {neu ? (
        <div className="neu-rs-keptacts" data-neu-rs-keptacts>
          {readOk ? (
            <div className="neu-rs-act" data-neu-rs-act-again>
              <button type="button" className="mini rs-read" data-neu-rs-again disabled={!shot.url || !!reading} onClick={readAgain}>Read again</button>
              {/* ASSUMPTION: the board's "It replaces the filled total." is reworded to say whose total it may replace (never one she typed) and to say who gets the photo; with a clash open it also says it clears Keep mine (RP5: "and discards Keep mine"). */}
              <span className="rs-est">{'Sends the photo to Anthropic’s AI again. It replaces the total it filled, not one you typed' + (clash ? ', and clears your Keep mine pick.' : '.')}</span>
            </div>
          ) : null}
          <div className="neu-rs-act" data-neu-rs-act-replace>
            {/* Replace photo only keeps the new photo. A photo goes to the reader only on a tap that says so ("Read again"). */}
            <button type="button" className="mini rs-read" data-neu-rs-replace disabled={!!reading} onClick={() => choose('keep')}>Replace photo</button>
            {/* ASSUMPTION: "Not read." added so the note says the new photo is not sent anywhere. */}
            <span className="rs-est">{'Swaps in a new photo. Not read. The old one is ' + (draft.photo === draft.photoSaved ? graceSentence() : 'deleted') + '.'}</span>
          </div>
        </div>
      ) : null}
    </div>
  ) : null;
  // RP8: a photo on the saved receipt that she took off is only set to go: the file stays until the save, so Undo works.
  const pendingRow = neu && !draft.photo && draft.photoSaved ? (
    <div className="neu-rs-pending" data-neu-rs-pending>
      <span className="neu-rs-pending-t"><b>Photo will be removed when you save</b>
        <span className="rs-est">{'Attaching a new photo takes its place. The old one is ' + graceSentence() + '.'}</span></span>
      <button type="button" className="mini rs-read" data-neu-rs-undo onClick={() => onChange({ photo: draft.photoSaved })}>Undo</button>
    </div>
  ) : null;
  const notes = (
    <>
      {keepErr ? <p className="rs-note" role="alert" data-rs-keep-err>{keepErr}</p> : null}
      {readErr && neu ? (
        <div className="neu-rs-err" role="alert" data-neu-rs-err ref={errRef}>
          <b>Couldn’t read the photo</b>
          <p className="rs-note" data-rs-read-err>{NEU_WORDS[readErr] || readErr}</p>
          {readOk ? (
            <div className="neu-rs-act">
              <button type="button" className="mini rs-read" data-neu-rs-another onClick={() => choose('read')}>Try another photo</button>
              <span className="rs-est" data-neu-rs-sends-again>Sends the photo to Anthropic’s AI</span>
            </div>
          ) : null}
        </div>
      ) : readErr ? <p className="rs-note" role="alert" data-rs-read-err>{readErr}</p> : null}
      {viewing && shot.url ? (
        <PhotoViewer photos={[{ id: draft.photo, url: shot.url }]} index={0} onIndex={() => {}} onClose={() => setViewing(false)}
          label={() => 'Receipt photo'} onExpired={() => showPhoto(draft.photo)} />
      ) : null}
    </>
  );
  const keptTail = draft.photo ? '' : keepOn ? (neu ? ' A kept photo can be seen by ' + WHO_SEES_NEU_PHRASE + ', and you can remove it any time.' : ' A kept photo is private to the people hosting this plan, and you can remove it any time.') : ' The photo won’t be kept.';
  // Said before the first photo goes anywhere: reading sends it to Anthropic; we keep it only if she keeps it.
  const fine = readOk
    ? 'Reading sends the photo to Anthropic, the company behind the reader. We don’t keep it unless you keep it with this receipt. It fills in what it can, and nothing saves until you tap Save receipt.' + keptTail
    : (draft.photo ? '' : neu ? 'A kept photo can be seen by ' + WHO_SEES_NEU_PHRASE + ', and you can remove it any time.' : 'A kept photo is private to the people hosting this plan, and you can remove it any time.');
  const photo = canAsk && !r.empty ? (
    <div className="rs-photo" data-rs-photo>
      <input ref={fileRef} type="file" accept="image/*" className="hpr-file"
        aria-hidden="true" tabIndex={-1} onChange={addPhoto} />
      {reading ? (
        <div className="rs-reading" role="status" data-rs-reading>
          <span>{reading === 'keep' ? 'Keeping your photo…' : 'Reading your receipt…'}</span>
          <button type="button" className="mini rs-read" onClick={stopReading}>{reading === 'keep' ? 'Cancel keeping' : 'Cancel reading'}</button>
          {neu ? <span className="rs-est" data-neu-rs-cancel-note>{reading === 'keep' ? 'Cancel stops keeping. A photo that finished uploading stays kept.' : 'Cancel stops the read. A photo that finished uploading stays kept.'}</span> : null}
        </div>
      ) : (
        <div className="rs-photo-acts">
          {readOk && !(neu && draft.photo) ? (neu ? (
            <div className="neu-rs-act">
              <button type="button" className="mini rs-read" data-rs-read onClick={() => choose('read')}>Read from a photo</button>
              <span className="rs-est" data-neu-rs-sends>Sends the photo to Anthropic’s AI</span>
            </div>
          ) : (
            <div className="neu-rs-act">
              <button type="button" className="mini rs-read" data-rs-read onClick={() => choose('read')}>Read from a photo</button>
              <span className="rs-est" data-rs-sends>Sends the photo to Anthropic’s AI</span>
            </div>
          )) : null}
          {!draft.photo && (keepOn || !readOk) ? <button type="button" className="mini rs-read" data-rs-keep-only onClick={() => choose('keep')}>{readOk ? 'Keep a photo only' : 'Keep a photo'}</button> : null}
        </div>
      )}
      {reading || draft.photo || !readOk ? null : (
        <button type="button" role="switch" aria-checked={keepOn ? 'true' : 'false'} className="rs-switch" data-rs-keep-switch
          onClick={() => onChange({ keep: !keepOn })}>
          <span className="rs-sw-l">Keep the photo with this receipt</span>
          <span className="rs-sw" aria-hidden="true"><i /></span>
        </button>
      )}
      {reading || !fine ? null : neu ? (
        <>
          <button type="button" className="mini rs-read" data-neu-rs-hide aria-expanded={hideDetails ? 'false' : 'true'} onClick={() => setHideDetails(!hideDetails)}>{hideDetails ? 'Show photo details' : 'Hide photo details'}</button>
          {hideDetails ? null : <p className="fine rs-fine" data-rs-photo-fine>{fine}</p>}
        </>
      ) : <p className="fine rs-fine" data-rs-photo-fine>{fine}</p>}
      {pendingRow}
      {keptRow}
      {notes}
    </div>
  ) : canAsk && draft.photo ? (
    <div className="rs-photo" data-rs-photo>{keptRow}{notes}</div>
  ) : null;
  const wide = neu && !!draft.photo;
  const bigPhoto = wide ? (
    <aside className="neu-rs-side" data-neu-rs-side>
      {shot.url ? (
        <button type="button" className="neu-rs-big" data-neu-rs-big aria-label="View the receipt photo larger" onClick={() => setViewing(true)}>
          <img src={shot.url} alt="Receipt photo" draggable="false" />
        </button>
      ) : null}
      <p className="fine rs-fine" data-neu-rs-retention>
        {'A photo you remove from a saved receipt is ' + graceSentence() + '. If you delete a plan, its photos go at the next nightly sweep. If you delete your account, your photos are removed at once.'}
      </p>
    </aside>
  ) : null;
  const body = (
    <div className={'rs-content' + (wide ? ' neu-rs-wide' : '')} data-neu-rs-content={neu ? '' : undefined}>
      {bigPhoto}
      {photo}
      <label className="rs-field">
        <span className="rs-l">Total</span>
        <span className="f-paid-box rs-box">$
          <input type="text" inputMode="decimal" enterKeyHint="done" autoComplete="off" aria-label="Total on the receipt"
            autoFocus placeholder={est > 0 ? String(Math.round(est + scope.typed)) : ''}
            value={draft.total} onChange={typeTotal} onKeyDown={enter} onBlur={() => setTouched(true)} />
        </span>
      </label>
      <p className="fine rs-fine">Includes tax and any coupons.</p>
      {seen ? (
        <>
          <p className={'rs-note' + (tstate === 'differs' ? ' rs-differs' : '')} role="status" data-rs-photo-total data-state={tstate}>
            Total on the photo <b>{fmt(seen.total)}</b>
            {tstate === 'differs' ? ' · This doesn’t match the total you typed. Check which one is right.' : tstate === 'same' ? (neu && fromRead ? ' · Matches the photo’s total.' : ' · Matches the total you typed.') : ''}
          </p>
          {clashCard}
          {cNote && !clash ? <p className="rs-note rs-differs" data-rs-check-note>{cNote}</p> : null}
          <p className="rs-note" data-rs-read-note>{clash && tstate === 'blank'
            ? 'Read from your photo by a model. The total isn’t filled in because the photo’s figures disagree. Check it against the receipt.'   // ASSUMPTION: new line for a held total
            : readNote(seen.justFilled)}</p>
          <label className="rs-field">
            <span className="rs-l">Store</span>
            <span className="f-paid-box rs-box rs-store">
              <input type="text" autoComplete="off" aria-label="Store on the receipt" value={draft.store || ''} onChange={set('store')} onKeyDown={enter} />
            </span>
          </label>
        </>
      ) : null}
      {r.empty ? (
        <div className="rs-empty" data-rs-empty>
          <p className="rs-note">Nothing on this run is checked off with a price to share this total across.</p>
          <button type="button" className="cta" onClick={pane ? onCancel : onDone}>Back to the run</button>
        </div>
      ) : (
        <>
          <button type="button" role="switch" aria-checked={draft.notOn ? 'true' : 'false'} className="rs-switch"
            onClick={() => onChange({ notOn: !draft.notOn })}>
            <span className="rs-sw-l">Some of this wasn’t for the party</span>
            <span className="rs-sw" aria-hidden="true"><i /></span>
          </button>
          {draft.notOn ? (
            <label className="rs-field">
              <span className="rs-l">Not for the party</span>
              <span className="f-paid-box rs-box">$
                <input type="text" inputMode="decimal" enterKeyHint="done" autoComplete="off" aria-label="Not for the party"
                  value={draft.not} onChange={set('not')} onKeyDown={enter} onBlur={() => setTouched(true)} />
              </span>
            </label>
          ) : null}
          {r.total > 0 ? (
            <div className="rs-party" data-rs-party><span className="rs-pl">For the party</span><b className="rs-pa">{fmt(r.forParty)}</b></div>
          ) : null}
          {touched && r.refused ? <p className="rs-note rs-refused" role="alert" data-rs-refused>{r.refused}</p> : null}
          {kept.length ? (
            <section className="rs-sec" data-rs-kept>
              <h3 className="rs-h">Kept as you entered {kept.length === 1 ? 'it' : 'them'}</h3>
              {kept.map((it) => (
                <div className="rs-row" key={it.id}><span className="rs-n">{nameOf(it)}</span><span className="rs-amt">{fmt(shoppingLineCost(it))}</span></div>
              ))}
            </section>
          ) : null}
          <section className="rs-sec">
            <h3 className="rs-h">{neu && seen ? 'Your split, by your estimates' : ok ? 'The rest, shared across ' + items(r.ids.length) : 'Shared across ' + items(scope.lines.length) + ' by their estimates'}</h3>
            {neu && seen ? <p className="fine rs-fine" data-neu-rs-unmatched>Not matched to shopping lines yet.</p> : null}
            {(ok ? r.ids.map((id) => scope.lines.find((it) => it.id === id)) : scope.lines).filter(Boolean).map((it) => (
              <div className="rs-row" key={it.id} data-rs-share>
                <span className="rs-n">{nameOf(it)}<span className="rs-est">{fmt(shoppingLineCost(it))} planned</span></span>
                {ok ? <span className="rs-amt">{fmt(r.patch.foodLocked[it.id])}</span> : null}
              </div>
            ))}
          </section>
          {seen ? (
            <section className="rs-sec" data-rs-seen>
              <h3 className="rs-h">What the photo showed</h3>
              {seen.lines.map((l, i) => (
                <div className="rs-row" key={i} data-rs-seen-line>
                  <span className="rs-n">{l.name}{l.qty && l.qty !== 1 ? <span className="rs-est">× {l.qty}</span> : null}</span>
                  <span className="rs-amt">{fmt(l.amount)}</span>
                </div>
              ))}
              {seen.truncated ? <p className="fine rs-fine">Only the first lines are shown.</p> : null}
              {seen.subtotal != null ? <div className="rs-row"><span className="rs-n">Subtotal on the photo</span><span className="rs-amt">{fmt(seen.subtotal)}</span></div> : null}
              {seen.tax != null ? <div className="rs-row"><span className="rs-n">Tax on the photo</span><span className="rs-amt">{fmt(seen.tax)}</span></div> : null}
              <div className="rs-row" data-rs-seen-total><span className="rs-n">Total on the photo</span><span className="rs-amt">{fmt(seen.total)}</span></div>
            </section>
          ) : null}
        </>
      )}
    </div>
  );

  if (pane) {
    return (
      <div className="fopen fo-pane rs-pane" role="region" aria-label={title} data-receipt-sheet data-rs-pane ref={root}>
        <div className="fo-bar fo-pane-bar rs-bar" data-rs-bar>
          <span className="fo-name">{title}{neu ? <span className="neu-rs-draft" data-neu-rs-draft>{draftTag}</span> : null}</span>
          <span className="rs-bar-acts">
            <button type="button" className="mini" onClick={onCancel}>Cancel</button>
            {r.empty ? null : save}
          </span>
        </div>
        {body}
        {neu && !r.empty && !ok ? <p className="fine rs-fine neu-rs-hint" data-neu-rs-hint>Enter the total to save</p> : null}
      </div>
    );
  }
  return (
    <div className="rs-layer">
      <div className="rs-scrim" onClick={onDone} />
      <div className="rsheet" role="dialog" aria-modal="true" aria-label={title} data-receipt-sheet ref={root} {...swipe}>
        <div className="rs-grabber" data-rs-grabber aria-hidden="true" />
        <div className="rs-head">
          <strong className="rs-title">{title}{neu ? <span className="neu-rs-draft" data-neu-rs-draft>{draftTag}</span> : null}</strong>
          <button type="button" className="sheet-done" onClick={onDone}>Done</button>
        </div>
        <div className="rs-scroll">{body}</div>
        {r.empty ? null : <div className="rs-foot">{neu ? <button type="button" className="mini neu-rs-cancel" data-neu-rs-cancel onClick={onCancel}>Cancel</button> : null}{save}{neu && !ok ? <p className="fine rs-fine neu-rs-hint" data-neu-rs-hint>Enter the total to save</p> : null}</div>}
      </div>
    </div>
  );
}
