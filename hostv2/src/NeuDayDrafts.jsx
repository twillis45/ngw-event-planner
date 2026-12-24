// ─── THE DAY'S TWO NOTES IN THE DEPTH LOOK (?neu=1; canvas TD8 "Everyone's part" and TD10 "Parking note") ──────────────
// Both sit on the shell's draft sheet and keep its words and its writes: the parking note is the app's own bracketed
// draft, the helper brief is draftHelperBrief. Nothing new is invented here.
//   TD10: every bracket is a blank WE left ("street / driveway / nearby lot — pick what fits"). Each option is a key; tapping
//         one fills that bracket. Saving is off until none is left, because guestSafeText withholds a note with a blank.
//   TD8:  the brief, editable, with the run of show's owners named; the hold texts it (the host's own Messages opens).
import { useState } from 'react';
import HoldToConfirm from './HoldToConfirm.jsx';
import { unfilledBlanks } from '@app/lib/guestFacing';
import { THE_SCHEDULE } from '@app/lib/scheduleWords';
import './neu-day.css';

// "[street / driveway / nearby lot — pick what fits]" -> ["street", "driveway", "nearby lot"]
export const blankOptions = (blank) => String(blank).replace(/^\[|\]$/g, '').split('—')[0].split('/').map((s) => s.trim()).filter(Boolean);

export function NeuParkingNote({ initial, onSave, onClose }) {
  const [text, setText] = useState(String(initial || ''));
  const blanks = unfilledBlanks(text);
  const fill = (blank, word) => setText((t) => t.replace(blank, word));
  return (
    <div className="neu-day-note" data-neu-parking-note>
      <textarea className="neu-day-note-text" data-parking-text rows={4} aria-label="Parking note" value={text} onChange={(e) => setText(e.target.value)} />
      {blanks.map((b, i) => {
        const opts = blankOptions(b);
        return opts.length > 1 ? (
          <div className="neu-day-picks" key={b + i} role="group" aria-label={'Pick one: ' + opts.join(', ')}>
            {opts.map((o) => <button type="button" key={o} className="neu-key" data-parking-pick onClick={() => fill(b, o)}>{o}</button>)}
          </div>
        ) : null;
      })}
      <p className="neu-day-note-w" data-parking-why>Pick a word in each bracket. Until you do, the app keeps this note out of anything guests get — an unfilled blank is our handwriting, not yours.</p>
      <button type="button" className="neu-key is-lit is-big" disabled={blanks.length > 0 || !text.trim()} onClick={() => onSave(text.trim())}>Save the parking note</button>
      <button type="button" className="neu-key" onClick={onClose}>Cancel</button>
    </div>
  );
}

export function NeuHelperPart({ body, owners, sample, onText, onChange }) {
  const who = owners.length > 1 ? owners.slice(0, -1).join(', ') + ' and ' + owners[owners.length - 1] : owners[0] || 'your helpers';
  return (
    <div className="neu-day-note" data-neu-helper-part>
      <p className="neu-day-note-w" data-helper-source>The app’s own draft, from {THE_SCHEDULE}{sample ? ' · owners are samples' : ''}</p>
      <textarea className="neu-day-note-text" data-helper-text rows={12} aria-label="Everyone’s part today" value={body} onChange={(e) => onChange(e.target.value)} />
      <HoldToConfirm label={'Hold to text ' + who} hint="Opens your Messages with this in it · let go to cancel" onConfirm={onText} />
    </div>
  );
}
