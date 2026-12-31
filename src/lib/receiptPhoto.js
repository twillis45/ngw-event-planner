// ─── receiptPhoto — a model's reading of a receipt photo, and what it may fill ─
//
// Photo receipts (owner approved a real parse, 12/8/2026). A vision model reads
// the photo on the server (POST /api/ai/parse-receipt, which validates it); this
// file is the client's one rule for what that reading may do to the receipt
// sheet's draft, and the one place a photo is shrunk before it is sent (the
// receipt's and the guest's).
//
// A reading is a DRAFT the host checks (06_AI_GROUNDING review-first):
//   - it fills the total and the store ONLY where the host has not typed;
//   - it never touches anything else, and never saves;
//   - what is saved is always the draft's total FIELD, which the host sees and
//     can edit, never the raw reading (the sheet's save reads draft.total).
// The line items are kept as a read-only list to check against. Matching them
// to shopping lines is a later step and is NOT done here.
// PURE except shrinkPhoto and shrinkForUpload, which need a browser.

export const READ_NOTE = 'Read from your photo by a model. Check it against the receipt.';
export const MAX_SIDE = 1600;
export const JPEG_QUALITY = 0.8;
export const UPLOAD_MAX_SIDE = 2560;      // a guest photo: what the server keeps (guest_photos.MAX_EDGE)
export const UPLOAD_JPEG_QUALITY = 0.92;  // high, since the server encodes it once more

const isNum = (v) => typeof v === 'number' && Number.isFinite(v) && v >= 0;

/** "47.6" → "47.60"; a whole number stays whole ("60"), as the sheet's own paidText does. */
export function totalText(n) {
  const v = Number(n);
  if (!Number.isFinite(v)) return '';
  return Number.isInteger(v) ? String(v) : v.toFixed(2);
}

/**
 * readingFrom(apiBody) → a clean reading, or null when the body is not one.
 * The server already validated it; this refuses a body that is not shaped like
 * that answer, so a wrong reply can never fill a field.
 */
export function readingFrom(body) {
  const r = body && body.ok === true ? body.receipt : null;
  if (!r || typeof r !== 'object' || !isNum(r.total) || !(r.total > 0)) return null;
  const lines = Array.isArray(r.lines)
    ? r.lines.filter((l) => l && typeof l.name === 'string' && l.name.trim() && isNum(l.amount))
      .map((l) => ({ name: l.name.trim(), qty: isNum(l.qty) && l.qty > 0 ? l.qty : null, amount: l.amount }))
    : [];
  return {
    store: typeof r.store === 'string' && r.store.trim() ? r.store.trim() : null,
    date: typeof r.date === 'string' ? r.date : null,
    subtotal: isNum(r.subtotal) ? r.subtotal : null,
    tax: isNum(r.tax) ? r.tax : null,
    total: r.total,
    lines,
    truncated: r.lines_truncated === true,
    // The server's own arithmetic over the printed figures (never the model's claim):
    // false = they do not add up, null = nothing could be checked.
    checksOut: r.checks_out === true ? true : r.checks_out === false ? false : null,
  };
}

const money = (v) => {
  const n = Number(String(v == null ? '' : v).replace(/[$,\s]/g, ''));
  return String(v == null ? '' : v).trim() === '' || !Number.isFinite(n) ? null : n;
};

/**
 * photoTotalState(typedTotal, reading) → 'none' | 'blank' | 'same' | 'differs'.
 * The Total field is what is saved; this only says how it stands against the photo,
 * so the sheet can show both side by side and say so in words when they differ.
 */
export function photoTotalState(typed, reading) {
  if (!reading || !(reading.total > 0)) return 'none';
  const t = money(typed);
  if (t == null) return 'blank';
  return Math.abs(t - reading.total) < 0.005 ? 'same' : 'differs';
}

/** The sentence for a reading whose printed arithmetic does not hold; null otherwise. */
export function checkNote(reading) {
  return reading && reading.checksOut === false
    ? 'The lines and totals on this photo don’t add up, so something may have been misread. Check each figure.'
    : null;
}

/**
 * linesDisagree(reading) → { lines, total } | null. When the server says the printed figures do not add up
 * (checksOut false) and the photo's lines (plus its tax) really differ from its total, both figures are named so
 * the host picks; nothing is picked for her. Cut-off lines cannot be summed, so they never claim a disagreement.
 */
export function linesDisagree(reading) {
  const r = reading;
  if (!r || r.checksOut !== false || r.truncated || !Array.isArray(r.lines) || !r.lines.length) return null;
  const sum = Math.round((r.lines.reduce((t, l) => t + l.amount, 0) + (r.tax || 0)) * 100) / 100;
  return Math.abs(sum - r.total) < 0.005 ? null : { lines: sum, total: r.total };
}

const blank = (v) => v == null || String(v).trim() === '';

/**
 * applyReceiptRead(draft, reading) → { patch, filled }.
 * patch is for the draft ({ total?, store?, read }); filled names the fields the
 * reading filled. A field is filled when it is empty, or when it still holds what
 * an earlier reading put there (a retake replaces its own fill, never her typing).
 * Anything she typed or chose (a store picked for the run) is left alone.
 */
export function applyReceiptRead(draft, reading) {
  const d = draft || {};
  const prev = d.read || null;
  const patch = {};
  const filled = [];
  const free = (field, was) => blank(d[field]) || (prev && was != null && String(d[field]) === String(was));
  if (reading && reading.total > 0 && free('total', prev && prev.filled && prev.filled.total)) {
    patch.total = totalText(reading.total); filled.push('total');
  }
  if (reading && reading.store && free('store', prev && prev.filled && prev.filled.store)) {
    patch.store = reading.store; filled.push('store');
  }
  // What each field was filled with, kept across a retake that left it alone, so a third
  // photo still knows which text is the reading's and which is hers.
  const was = (prev && prev.filled) || {};
  patch.read = { ...reading, justFilled: filled, filled: { total: patch.total != null ? patch.total : (was.total != null ? was.total : null),
    store: patch.store != null ? patch.store : (was.store != null ? was.store : null) } };
  return { patch, filled };
}

/**
 * holdClashingTotal(draft, patch, reading) → patch. When the reading's own lines disagree with its total (linesDisagree) and the
 * reading was about to fill the Total, the total is left blank instead: both figures are shown and she picks. The store, her typed
 * total and everything else in the patch are as applyReceiptRead made them. (Depth look only.)
 */
export function holdClashingTotal(draft, patch, reading) {
  if (!patch || patch.total == null || !linesDisagree(reading)) return patch;
  const { total, ...rest } = patch;
  const was = (draft && draft.read && draft.read.filled) || {};
  return { ...rest, read: { ...patch.read, justFilled: (patch.read.justFilled || []).filter((f) => f !== 'total'),
    filled: { ...patch.read.filled, total: was.total != null ? was.total : null } } };
}

/** The one line under the fields after a reading: what was filled, what was left. */
export function readNote(filled) {
  const f = filled || [];
  if (f.length) return READ_NOTE;
  return 'Read from your photo by a model. What you typed was left as it is. Check it against the receipt.';
}

/** The longest side held to `max`, the other scaled with it; never enlarged. */
export function fitWithin(w, h, max = MAX_SIDE) {
  const long = Math.max(w, h);
  if (!(long > 0) || long <= max) return { width: Math.round(w), height: Math.round(h) };
  const k = max / long;
  return { width: Math.max(1, Math.round(w * k)), height: Math.max(1, Math.round(h * k)) };
}

/** The opened picture drawn at this size as a JPEG on white, or null. Closes the source. */
async function drawJpeg(src, { width, height }, quality) {
  const canvas = document.createElement('canvas');
  canvas.width = width; canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.fillStyle = 'white'; ctx.fillRect(0, 0, width, height); // a transparent PNG reads on white
  ctx.drawImage(src, 0, 0, width, height);
  if (src.close) src.close();
  return new Promise((ok) => canvas.toBlob(ok, 'image/jpeg', quality));
}

/**
 * shrinkForUpload(file) → the file to send: a JPEG no longer than UPLOAD_MAX_SIDE
 * when the photo is larger than that, otherwise the file itself. Never throws:
 * anything this browser can't do is left to the server, which answers for it.
 */
export async function shrinkForUpload(file) {
  if (!file || !/^image\/(jpe?g|png|webp)$/i.test(file.type || '') || typeof createImageBitmap !== 'function') return file;
  try {
    const src = await createImageBitmap(file, { imageOrientation: 'from-image' });
    if (Math.max(src.width, src.height) <= UPLOAD_MAX_SIDE) { if (src.close) src.close(); return file; }
    return (await drawJpeg(src, fitWithin(src.width, src.height, UPLOAD_MAX_SIDE), UPLOAD_JPEG_QUALITY)) || file;
  } catch { return file; }
}

/**
 * shrinkPhoto(file) → { base64, mediaType: 'image/jpeg', blob }.
 * The photo is drawn at no more than 1600px on its long side and saved as JPEG
 * at 0.8, so it is a few hundred KB, and whatever the browser can open is a JPEG the server accepts. It lives in memory only. Throws an Error
 * with a host-readable message when the file is not an image the browser can open.
 */
/** The sentence for a photo the browser could not open. The format is named only when the file really is one
 *  browsers commonly cannot decode (HEIC/HEIF); for anything else it is not known, so it is not claimed. */
export function cannotOpen(file) {
  const heic = !!file && (/hei[cf]/i.test(file.type || '') || /\.hei[cf]$/i.test(file.name || ''));
  return heic
    ? 'This browser couldn’t open that HEIC photo. Try a JPEG or PNG, or type the total.'
    : 'We couldn’t open that photo. Try another, or type the total.';
}

export async function shrinkPhoto(file) {
  const fail = () => new Error(cannotOpen(file));
  if (!file || (file.type && !/^image\//i.test(file.type))) throw fail();
  let src; let w; let h;
  try {
    if (typeof createImageBitmap === 'function') {
      src = await createImageBitmap(file, { imageOrientation: 'from-image' });
      w = src.width; h = src.height;
    } else {
      const url = URL.createObjectURL(file);
      try {
        src = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = url; });
      } finally { URL.revokeObjectURL(url); }
      w = src.naturalWidth; h = src.naturalHeight;
    }
  } catch { throw fail(); }
  const blob = await drawJpeg(src, fitWithin(w, h), JPEG_QUALITY);
  if (!blob) throw fail();
  const base64 = await new Promise((ok, no) => {
    const fr = new FileReader();
    fr.onload = () => ok(String(fr.result).split(',')[1] || '');
    fr.onerror = no; fr.readAsDataURL(blob);
  });
  if (!base64) throw fail();
  return { base64, mediaType: 'image/jpeg', blob };
}

/** The kept photo, fetched through its signed link, as a File ("Read again"). Only on the host's tap; nothing is sent anywhere. */
export async function photoFileFromUrl(url) {
  const blob = await (await fetch(url)).blob();
  return new File([blob], 'receipt.jpg', { type: blob.type || 'image/jpeg' });
}
