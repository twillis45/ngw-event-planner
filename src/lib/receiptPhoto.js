// ─── receiptPhoto — a model's reading of a receipt photo, and what it may fill ─
//
// Photo receipts (owner approved a real parse, 12/8/2026). A vision model reads
// the photo on the server (POST /api/ai/parse-receipt, which validates it); this
// file is the client's one rule for what that reading may do to the receipt
// sheet's draft, and the one place the photo is shrunk before it is sent.
//
// A reading is a DRAFT the host checks (06_AI_GROUNDING review-first):
//   - it fills the total and the store ONLY where the host has not typed;
//   - it never touches anything else, and never saves;
//   - what is saved is always the draft's total FIELD, which the host sees and
//     can edit, never the raw reading (the sheet's save reads draft.total).
// The line items are kept as a read-only list to check against. Matching them
// to shopping lines is a later step and is NOT done here.
// PURE except shrinkPhoto, which needs a browser.

export const READ_NOTE = 'Read from your photo by a model. Check it against the receipt.';
export const MAX_SIDE = 1600;
export const JPEG_QUALITY = 0.8;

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
  };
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

/**
 * shrinkPhoto(file) → { base64, mediaType: 'image/jpeg', blob }.
 * The photo is drawn at no more than 1600px on its long side and saved as JPEG
 * at 0.8, so it is a few hundred KB, and whatever the camera made (HEIC on an
 * iPad) is a JPEG the server accepts. It lives in memory only. Throws an Error
 * with a host-readable message when the file is not an image the browser can open.
 */
export async function shrinkPhoto(file) {
  const fail = () => new Error('We couldn’t open that photo. Try another, or type the total.');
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
  const { width, height } = fitWithin(w, h);
  const canvas = document.createElement('canvas');
  canvas.width = width; canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw fail();
  ctx.fillStyle = 'white'; ctx.fillRect(0, 0, width, height); // a transparent PNG reads on white
  ctx.drawImage(src, 0, 0, width, height);
  if (src.close) src.close();
  const blob = await new Promise((ok) => canvas.toBlob(ok, 'image/jpeg', JPEG_QUALITY));
  if (!blob) throw fail();
  const base64 = await new Promise((ok, no) => {
    const fr = new FileReader();
    fr.onload = () => ok(String(fr.result).split(',')[1] || '');
    fr.onerror = no; fr.readAsDataURL(blob);
  });
  if (!base64) throw fail();
  return { base64, mediaType: 'image/jpeg', blob };
}
