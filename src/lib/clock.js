// The one reader for a stored clock time. No imports, so anything can use it.
// Two forms are stored: "16:00" (the time field) and "4:00 PM" (a plan made
// from a sentence). Copies that read only the digits sent "4:00 PM" out as
// "4:00 AM" (helper ask, found live 11/19/2026).

const pad = (n) => String(n).padStart(2, '0');

// Sample vendors carry their arrival with its date, with or without seconds and a note: "2026-09-11 16:00 (Fri check-in)".
// Raw, that was shown to the host (12/29/2026). A time with a zone ("…Z") is left unread, never guessed at.
function clockParts(s) {
  const raw = String(s || '').trim();
  const m = /^\d{4}-\d{2}-\d{2}[ T](\d{1,2}:\d{2})(?::\d{2}(?:\.\d+)?)?( \([^)]*\))?$/.exec(raw);
  return m ? { time: m[1], note: m[2] || '' } : { time: raw, note: '' };
}

/** "8:14 PM" → 1214. Null on anything else — we never guess at a time we cannot read. */
export function parseClock(s) {
  const t = clockParts(s).time;
  let m = /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i.exec(t);
  if (m) {
    let h = Number(m[1]) % 12;
    if (/pm/i.test(m[3])) h += 12;
    return h * 60 + Number(m[2]);
  }
  m = /^(\d{1,2}):(\d{2})$/.exec(t);
  if (m && Number(m[1]) < 24 && Number(m[2]) < 60) return Number(m[1]) * 60 + Number(m[2]);
  return null;
}

/** "16:00" or "4:00 PM" → "4:00 PM"; '' when unreadable. The one reader every
 *  page uses: copies that took only the digits sent "4:00 PM" out as "4:00 AM". */
export function clock12(s) {
  const min = parseClock(s);
  return min == null ? '' : `${Math.floor(min / 60) % 12 || 12}:${pad(min % 60)} ${min >= 720 ? 'PM' : 'AM'}${clockParts(s).note}`;
}

/** "5:00 PM" or "17:00" → "17:00", the shape a time input shows; '' when unreadable. The one conversion for a time field. */
export function clock24(s) {
  const min = parseClock(s);
  return min == null ? '' : `${pad(Math.floor(min / 60))}:${pad(min % 60)}`;
}

/** "17:00" or "5:00 PM" → "5 PM", "5:30 PM": the short 12-hour words (no :00); '' when unreadable. The one reader for the rail and the date page. */
export function clockShort(s) {
  const min = parseClock(s);
  if (min == null) return '';
  const h = Math.floor(min / 60); const mm = min % 60;
  return (h % 12 || 12) + (mm ? ':' + pad(mm) : '') + (h < 12 ? ' AM' : ' PM');
}
